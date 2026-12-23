//! The pipe Discord opens for the applications of the same computer.
//!
//! Each message is an operation, a length, then JSON. Nothing here waits for
//! an answer without a limit: what has not arrived is looked at again later.

use std::{
    fs::{File, OpenOptions},
    io::{self, Read, Write},
    os::windows::{fs::OpenOptionsExt, io::AsRawHandle},
    thread,
    time::{Duration, Instant},
};

use serde_json::{json, Value};
use windows::Win32::{Foundation::HANDLE, System::Pipes::PeekNamedPipe};

const HANDSHAKE: u32 = 0;
const FRAME: u32 = 1;
const CLOSE: u32 = 2;
const PING: u32 = 3;
const PONG: u32 = 4;

const HEADER: usize = 8;
const MAX_LENGTH: usize = 1024 * 1024;
const LOGIN_CHECK: Duration = Duration::from_millis(50);
/// Another program could own the pipe: it may know who we are, not act as us.
const SECURITY_IDENTIFICATION: u32 = 0x0001_0000;

pub struct Pipe(File);

fn broken(message: impl Into<String>) -> io::Error {
    io::Error::new(io::ErrorKind::BrokenPipe, message.into())
}

impl Pipe {
    /// Discord uses the first free number, for its stable, PTB and Canary
    /// versions.
    pub fn open() -> io::Result<Self> {
        (0..10)
            .find_map(|i| Self::open_at(&format!(r"\\.\pipe\discord-ipc-{i}")).ok())
            .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "Discord is not running"))
    }

    fn open_at(path: &str) -> io::Result<Self> {
        OpenOptions::new()
            .read(true)
            .write(true)
            .security_qos_flags(SECURITY_IDENTIFICATION)
            .open(path)
            .map(Self)
    }

    /// Introduces the application, and waits for Discord to accept it.
    pub fn login(
        &mut self,
        client_id: &str,
        timeout: Duration,
        still_wanted: impl Fn() -> bool,
    ) -> io::Result<()> {
        let start = Instant::now();
        self.write(HANDSHAKE, &json!({ "v": 1, "client_id": client_id }))?;
        loop {
            if let Some(answer) = self.read()? {
                return match answer["evt"].as_str() {
                    Some("READY") => Ok(()),
                    _ => Err(broken(format!("refused: {answer}"))),
                };
            }
            if !still_wanted() {
                return Err(broken("no longer wanted"));
            }
            if start.elapsed() > timeout {
                return Err(io::Error::new(io::ErrorKind::TimedOut, "login timed out"));
            }
            thread::sleep(LOGIN_CHECK);
        }
    }

    pub fn send(&mut self, command: &Value) -> io::Result<()> {
        self.write(FRAME, command)
    }

    fn write(&mut self, operation: u32, content: &Value) -> io::Result<()> {
        let content = content.to_string();
        let mut message = Vec::with_capacity(HEADER + content.len());
        message.extend(operation.to_le_bytes());
        message.extend((content.len() as u32).to_le_bytes());
        message.extend(content.as_bytes());
        self.0.write_all(&message)
    }

    /// The next answer, if one has fully arrived. Fails once Discord is gone.
    pub fn read(&mut self) -> io::Result<Option<Value>> {
        loop {
            let mut header = [0; HEADER];
            let available = self.peek(&mut header)?;
            if available < HEADER {
                return Ok(None);
            }
            let number = |i: usize| u32::from_le_bytes([0, 1, 2, 3].map(|j| header[i + j]));
            let (operation, length) = (number(0), number(4) as usize);
            if length > MAX_LENGTH {
                return Err(broken("message too long"));
            }
            if available < HEADER + length {
                return Ok(None);
            }
            let mut message = vec![0; HEADER + length];
            self.0.read_exact(&mut message)?;
            let content = serde_json::from_slice(&message[HEADER..]).unwrap_or_default();
            match operation {
                FRAME => return Ok(Some(content)),
                PING => self.write(PONG, &content)?,
                CLOSE => return Err(broken(format!("closed by Discord: {content}"))),
                _ => {}
            }
        }
    }

    /// Copies the start of what has arrived, and tells how much there is.
    fn peek(&self, start: &mut [u8; HEADER]) -> io::Result<usize> {
        let mut available = 0;
        unsafe {
            PeekNamedPipe(
                HANDLE(self.0.as_raw_handle()),
                Some(start.as_mut_ptr().cast()),
                HEADER as u32,
                None,
                Some(&mut available),
                None,
            )
        }
        .map_err(|e| broken(e.message()))?;
        Ok(available as usize)
    }
}

impl Drop for Pipe {
    fn drop(&mut self) {
        let _ = self.write(CLOSE, &json!({}));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::windows::io::FromRawHandle;
    use windows::{
        core::HSTRING,
        Win32::{
            Storage::FileSystem::PIPE_ACCESS_DUPLEX,
            System::Pipes::{ConnectNamedPipe, CreateNamedPipeW, PIPE_TYPE_BYTE, PIPE_WAIT},
        },
    };

    /// A stand-in for Discord, on a pipe of its own.
    fn server(name: &str) -> (File, String) {
        let path = format!(r"\\.\pipe\deezer-enhanced-{name}-{}", std::process::id());
        let pipe = unsafe {
            CreateNamedPipeW(
                &HSTRING::from(&path),
                PIPE_ACCESS_DUPLEX,
                PIPE_TYPE_BYTE | PIPE_WAIT,
                1,
                65536,
                65536,
                0,
                None,
            )
        };
        assert!(!pipe.is_invalid());
        (unsafe { File::from_raw_handle(pipe.0) }, path)
    }

    fn receive(server: &mut File) -> (u32, Value) {
        let mut header = [0; 8];
        server.read_exact(&mut header).unwrap();
        let number = |i: usize| u32::from_le_bytes(header[i..i + 4].try_into().unwrap());
        let mut content = vec![0; number(4) as usize];
        server.read_exact(&mut content).unwrap();
        (number(0), serde_json::from_slice(&content).unwrap())
    }

    fn message(operation: u32, content: &str) -> Vec<u8> {
        let mut bytes = operation.to_le_bytes().to_vec();
        bytes.extend((content.len() as u32).to_le_bytes());
        bytes.extend(content.as_bytes());
        bytes
    }

    #[test]
    fn talks_to_discord() {
        let (mut discord, path) = server("talk");
        let side = thread::spawn(move || {
            let _ = unsafe { ConnectNamedPipe(HANDLE(discord.as_raw_handle()), None) };
            let hello = receive(&mut discord);
            discord
                .write_all(&message(FRAME, r#"{"evt":"READY"}"#))
                .unwrap();
            let sent = receive(&mut discord);
            // A ping, then an answer that arrives in two parts.
            discord.write_all(&message(PING, r#"{"n":1}"#)).unwrap();
            let answer = message(FRAME, r#"{"evt":null}"#);
            discord.write_all(&answer[..10]).unwrap();
            thread::sleep(Duration::from_millis(50));
            discord.write_all(&answer[10..]).unwrap();
            let pong = receive(&mut discord);
            (hello, sent, pong, discord)
        });

        let mut pipe = Pipe::open_at(&path).unwrap();
        pipe.login("123", Duration::from_secs(5), || true).unwrap();
        pipe.send(&json!({ "cmd": "X" })).unwrap();
        let start = Instant::now();
        let answer = loop {
            if let Some(answer) = pipe.read().unwrap() {
                break answer;
            }
            assert!(start.elapsed() < Duration::from_secs(5));
            thread::sleep(Duration::from_millis(5));
        };
        assert_eq!(answer, json!({ "evt": null }));

        let (hello, sent, pong, discord) = side.join().unwrap();
        assert_eq!(hello, (HANDSHAKE, json!({ "v": 1, "client_id": "123" })));
        assert_eq!(sent, (FRAME, json!({ "cmd": "X" })));
        assert_eq!(pong, (PONG, json!({ "n": 1 })));
        // Discord stops.
        drop(discord);
        assert!(pipe.read().is_err());
    }

    #[test]
    fn does_not_wait_forever() {
        let (_discord, path) = server("silent");
        let mut pipe = Pipe::open_at(&path).unwrap();
        let error = pipe
            .login("123", Duration::from_millis(100), || true)
            .unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::TimedOut);
        assert!(pipe
            .login("123", Duration::from_secs(60), || false)
            .is_err());
    }
}
