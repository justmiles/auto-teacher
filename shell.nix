{ pkgs ? import <nixpkgs> { } }:

pkgs.mkShell {
  name = "auto-linds-dev";

  buildInputs = with pkgs; [
    # Node.js environment
    nodejs_24
    yarn

    zip

    # Web extension development
    web-ext

    # Linting and formatting
    eslint_d
  ];

  shellHook = ''
    echo "🎓 AutoLinds Chrome Extension Development Environment"
    echo "=================================================="
    echo ""
    echo "Available commands:"
    echo "  make install     - Install npm dependencies"
    echo "  make lint        - Run ESLint"
    echo "  make build       - Build extension package"
    echo "  make clean       - Clean build artifacts"
    echo "  make package     - Create distribution package"
    echo "  make dev         - Start development mode"
    echo "  make validate    - Validate extension manifest"
    echo ""
    echo "Node.js version: $(node --version)"
    echo "npm version: $(npm --version)"
    echo "Chromium available: $(which chromium >/dev/null && echo "✓" || echo "✗")"
    echo ""

    # Set up npm bin path
    export PATH="$PWD/node_modules/.bin:$PATH"

    # Chrome extension development environment variables
    export CHROME_BIN=$(which chromium || which google-chrome)
    export NODE_ENV=development

    # Create necessary directories
    mkdir -p dist
    mkdir -p .cache

    # Install dependencies if package-lock.json exists but node_modules doesn't
    if [[ -f package-lock.json && ! -d node_modules ]]; then
      echo "Installing npm dependencies..."
      npm ci
    fi
  '';

  # Environment variables
  env = {
    # Prevent npm from using global packages
    NPM_CONFIG_PREFIX = toString ./npm-prefix;

    # Set cache directories
    NPM_CONFIG_CACHE = toString ./.cache/npm;
    NODE_PATH = toString ./node_modules;

    # Chrome extension specific
    EXTENSION_ID = "auto-linds-dev";
    TARGET_BROWSER = "chromium";

    # Development flags
    NODE_ENV = "development";
    DEBUG = "web-ext*";
  };
}
