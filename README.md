# Neon Protocol: Breach

Neon Protocol: Breach is a neon sci-fi arcade runner built with JavaScript, HTML, and CSS, with an Electron desktop app for Windows.

## Features

- Fast-paced gameplay with multiple enemy types
- Shield and dash-recharge power-ups
- Multiple difficulty levels, tutorial, score and combo tracking
- Unlockable skins, saved progress, controller support, and remappable keyboard controls
- Portable Windows executable

## Technology

- JavaScript for game logic
- HTML and CSS for the game interface and presentation
- Electron for the desktop application
- electron-builder for packaging the Windows portable executable

## Run from source

Install Node.js and npm, then open a terminal in this folder and run:

1. `npm install`
2. `npm start`

## Build the Windows app

On Windows, run `BUILD-PC.bat`. It installs the project dependencies if needed and builds the portable executable in the `dist` folder. The built executable does not require a separate Python or Node.js installation to play.

## Download the ready-to-play build

The PC build is split into eight parts because the ZIP is about 80 MB. Download `DOWNLOAD-NEON-PROTOCOL-v1.6.bat` from this repository, put it in an empty folder on Windows, and run it to download the parts and reassemble the ZIP. Extract the ZIP and run `Neon-Protocol-Breach-1.6.0.exe`.
