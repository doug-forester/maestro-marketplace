# maestro-marketplace

The Maestro marketplace: the libraries Maestro installs presets from by default.

Each release publishes a signed `index.json` and one archive per item version. Maestro checks the signature, the publisher identity and the serial before it reads anything else. Changes reach `main` only through reviewed pull requests.
