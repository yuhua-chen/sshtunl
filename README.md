# SSH Tunnel Manager

![Node.js Version](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![Version](https://img.shields.io/badge/version-1.0.0-blue)

![Cover](./cover.jpg)


A simple and easy-to-use SSH tunnel management tool for quickly creating and managing multiple SSH tunnel connections.

## Features

- 🔧 Interactive SSH tunnel configuration management
- 🚀 Quick connection to saved tunnels
- ⏱️ Connection duration display
- 📝 Configuration stored in `~/.ssh-tunnels/config`

## Installation

### Global Installation (Recommended)

```bash
npm install -g sshtunl
```

After installation, you can use the `sshtunl` command anywhere:

```bash
sshtunl add
sshtunl connect my-tunnel
```

### Local Development

```bash
git clone <repository-url>
cd sshtunl
npm install
node bin/index.js add
```

## Usage

### Add a Tunnel

```bash
sshtunl add
```

You will be prompted to enter:
- Tunnel name
- SSH user
- SSH host
- Local port
- Remote host (default: 127.0.0.1)
- Remote port

### Connect to a Tunnelect to a Tunnel

```bash
# Method 1: Use tunnel name with connect command
sshtunl connect <tunnel-name>

# Method 2: Use tunnel name as first argument (shorthand)
sshtunl <tunnel-name>

# Method 3: No arguments, interactive selection
sshtunl
```

### Edit a Tunnel a Tunnel

```bash
# Edit specific tunnel
sshtunl edit <tunnel-name>

# Interactive selection
sshtunl edit
```

### Delete a Tunnelte a Tunnel

```bash
# Delete specific tunnel
sshtunl delete <tunnel-name>

# Interactive selection
sshtunl delete
```

### Show Help

```bash
sshtunl help
```

## Configuration File Example

Configuration file is located at `~/.ssh-tunnels/config` with the following format:

```
[project]
user=ubuntu
host=1.2.3.4
local_port=3336
remote_host=127.0.0.1
remote_port=3306

[apple]
user=ubuntu
host=12.34.56.78
local_port=3337
remote_host=127.0.0.1
remote_port=3306
```

## Example Usage

Connecting to a database:

```bash
# Create SSH tunnel to remote MySQL
sshtunl project

# Then connect to local port in another terminal
mysql -h 127.0.0.1 -P 3336 -u user -p
```

## Dependencies

- [chalk](https://github.com/chalk/chalk) - Terminal color output
- [prompts](https://github.com/terkelg/prompts) - Interactive command line prompts

## License

MIT