## Install the MongoDB database
``mongod --dbpath ~/mongodb``

## Install node modules
``npm install``

## Initialize the MongoDB database
``node loadDatabase.js``

## Build and start the app
``npm run build``
``node webServer.js``

Or watch rebuild:
``npm run build:w``

Open http://localhost:3000/photo-share.html

Login page: http://localhost:3000/photo-share.html#/login-register

Seed users (password `weak` for all): login name = last name lowercased, e.g. `took`, `malcolm`, `ripley`, `kenobi`, `ludgate`, `ousterhout`.

Session: 1 hour after login. Only **Logout** ends the session early. Refresh the page keeps you logged in while the session is valid.
