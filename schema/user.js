"use strict";

var mongoose = require('mongoose');

var userSchema = new mongoose.Schema({
    first_name: String,
    last_name: String,
    location: String,
    description: String,
    occupation: String,
    login_name: String,
    password: String
});

var User = mongoose.model('User', userSchema);

module.exports = User;
