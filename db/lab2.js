
var mongoose = require('mongoose');

var MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1/lab2';
var MONGO_OPTIONS = { useNewUrlParser: true, useUnifiedTopology: true };

function connectMongo() {
    return mongoose.connect(MONGO_URI, MONGO_OPTIONS);
}

module.exports = {
    MONGO_URI: MONGO_URI,
    MONGO_OPTIONS: MONGO_OPTIONS,
    connectMongo: connectMongo
};
