# AutoLinds Chrome Extension

Because your time is worth more than your professional integrity.

## Installation

### From Source (Development)

1. **Download** the auto-linds.zip and extract it somewhere on your device
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** by toggling the switch in the top-right corner
4. **Click "Load unpacked"** and select the AutoLinds project folder
5. **Pin the extension** to your toolbar for easy access

## Development

### Quick Start

```bash
# Enter Nix development environment
nix-shell

# Install dependencies
make install

# Or build for testing
make build
```

Load the `./build` directory as an unpacked extension.

1.  Go to the Extensions page by entering chrome://extensions in a new tab.
2.  Enable Developer Mode by clicking the toggle switch next to Developer mode.
3.  Click the Load unpacked button and select the extension `./build` directory.

### Building for Distribution

```bash
# Using Makefile
make package
```

The production package will be created as `dist/auto-linds-{version}.zip` ready for Chrome Web Store submission.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Changelog

### Version 1.0.0

- Initial release

---

**Made with ❤️ for educators everywhere**
