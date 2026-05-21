"use strict";

var ObjectId = require('mongodb').ObjectId;
var mongoose = require('mongoose');
mongoose.Promise = require('bluebird');
var async = require('async');

var User = require('./schema/user.js');
var Photo = require('./schema/photo.js');
var SchemaInfo = require('./schema/schemaInfo.js');
var mongoConfig = require('./db/lab2.js');

const session = require('express-session');
const bodyParser = require('body-parser');
const multer = require('multer');
const processFormBody = multer({ storage: multer.memoryStorage() }).single('uploadedphoto');
var MongoStore = require('connect-mongo')(session);
const fs = require('fs');

var express = require('express');
var app = express();

app.use(express.static(__dirname));

const SESSION_MAX_AGE_MS = 60 * 60 * 1000;

app.use(session({
    secret: 'lab2SecretKey',
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
        maxAge: SESSION_MAX_AGE_MS,
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
    },
    store: new MongoStore({
        mongooseConnection: mongoose.connection,
        ttl: SESSION_MAX_AGE_MS / 1000,
    }),
}));

app.use(bodyParser.json());

function hasSessionRecord(request, response, next) {
    if (request.session.userIdRecord) {
        next();
    } else {
        response.status(401).json({ message: 'Unauthorized' });
    }
}

app.post('/user', function (request, response) {
    const newUser = request.body;
    if (!(newUser.first_name && newUser.last_name && newUser.password)) {
        response.status(400).json({ message: 'The first_name, last_name, and password must be non-empty strings' });
        return;
    }
    User.findOne({ login_name: newUser.login_name })
        .then(function (user) {
            if (user) {
                response.status(400).json({ message: 'The login name already exists, please choose a different login name' });
            } else {
                return User.create(newUser).then(function () {
                    response.status(200).json({ message: 'User created successfully!' });
                });
            }
        })
        .catch(function () {
            response.status(400).json({ message: 'Other error occured' });
        });
});

app.post('/photos/new', hasSessionRecord, function (request, response) {
    processFormBody(request, response, function (err) {
        if (err || !request.file) {
            response.status(400).json({ message: 'Error processing uploaded photo' });
            return;
        }
        if (request.file.buffer.length === 0) {
            response.status(400).json({ message: 'Uploaded photo is empty' });
            return;
        }
        const timestamp = new Date().valueOf();
        const filename = 'U' + String(timestamp) + request.file.originalname;
        fs.writeFile('./images/' + filename, request.file.buffer, function (writeErr) {
            if (writeErr) {
                console.log('Error writing photo file:', writeErr);
            }
        });
        Photo.create({
            file_name: filename,
            date_time: timestamp,
            user_id: request.session.userIdRecord
        })
            .then(function () {
                response.status(200).send();
            })
            .catch(function (e) {
                console.log('Error saving photo:', e);
                response.status(400).json({ message: 'Error saving photo' });
            });
    });
});

app.post('/commentsOfPhoto/:photo_id', hasSessionRecord, function (request, response) {
    const commentText = request.body.comment;
    if (!commentText || String(commentText).trim().length === 0) {
        response.status(400).json({ message: 'Empty comment is not allowed' });
        return;
    }
    Photo.findOne({ _id: new ObjectId(request.params.photo_id) })
        .then(function (photo) {
            if (!photo) {
                response.status(400).json({ message: 'Photo not found' });
                return;
            }
            const commentObj = {
                comment: commentText,
                date_time: new Date().toISOString(),
                user_id: request.session.userIdRecord
            };
            if (!photo.comments) {
                photo.comments = [commentObj];
            } else {
                photo.comments.push(commentObj);
            }
            return photo.save().then(function () {
                response.status(200).send();
            });
        })
        .catch(function (error) {
            console.error('Error adding comment:', error);
            response.status(400).json({ message: 'Other error occured' });
        });
});

app.post('/admin/login', function (request, response) {
    User.findOne({ login_name: request.body.login_name })
        .then(function (user) {
            if (!user) {
                response.status(400).json({ message: 'Login name "' + request.body.login_name + '" does not exist, please try again' });
            } else if (user.password !== request.body.password) {
                response.status(400).json({ message: 'Password is not correct, please try again' });
            } else {
                const userObj = JSON.parse(JSON.stringify(user));
                request.session.regenerate(function (regenErr) {
                    if (regenErr) {
                        response.status(500).json({ message: 'Session error' });
                        return;
                    }
                    request.session.userIdRecord = userObj._id;
                    request.session.save(function (saveErr) {
                        if (saveErr) {
                            response.status(500).json({ message: 'Session error' });
                            return;
                        }
                        response.status(200).json({
                            first_name: userObj.first_name,
                            _id: userObj._id,
                        });
                    });
                });
            }
        })
        .catch(function () {
            response.status(400).json({ message: 'Other error occured' });
        });
});

app.get('/admin/current-user', function (request, response) {
    if (!request.session.userIdRecord) {
        response.status(401).json({ message: 'Not logged in' });
        return;
    }
    User.findById(request.session.userIdRecord, '_id first_name')
        .then(function (user) {
            if (!user) {
                request.session.destroy(function () {
                    response.status(401).json({ message: 'Not logged in' });
                });
                return;
            }
            response.status(200).json({ _id: user._id, first_name: user.first_name });
        })
        .catch(function () {
            response.status(401).json({ message: 'Not logged in' });
        });
});

app.post('/admin/logout', function (request, response) {
    if (!request.session.userIdRecord) {
        response.status(400).json({ message: 'User is not logged in' });
        return;
    }
    request.session.destroy(function (err) {
        if (err) {
            response.status(400).send();
        } else {
            response.status(200).send();
        }
    });
});

app.get('/', function (request, response) {
    response.send('Simple web server of files from ' + __dirname);
});

app.get('/test/:p1', hasSessionRecord, function (request, response) {
    var param = request.params.p1 || 'info';

    if (param === 'info') {
        SchemaInfo.find({}, function (err, info) {
            if (err) {
                response.status(500).send(JSON.stringify(err));
                return;
            }
            if (info.length === 0) {
                response.status(500).send('Missing SchemaInfo');
                return;
            }
            response.end(JSON.stringify(info[0]));
        });
    } else if (param === 'counts') {
        var collections = [
            { name: 'user', collection: User },
            { name: 'photo', collection: Photo },
            { name: 'schemaInfo', collection: SchemaInfo }
        ];
        async.each(collections, function (col, done_callback) {
            col.collection.countDocuments({}, function (err, count) {
                col.count = count;
                done_callback(err);
            });
        }, function (err) {
            if (err) {
                response.status(500).send(JSON.stringify(err));
            } else {
                var obj = {};
                for (var i = 0; i < collections.length; i++) {
                    obj[collections[i].name] = collections[i].count;
                }
                response.end(JSON.stringify(obj));
            }
        });
    } else {
        response.status(400).send('Bad param ' + param);
    }
});

app.get('/user/list', hasSessionRecord, function (request, response) {
    User.find({}, '_id first_name last_name', function (err, users) {
        if (err) {
            response.status(500).send(JSON.stringify(err));
            return;
        }
        response.json(users);
    });
});

app.get('/user/:id', hasSessionRecord, function (request, response) {
    const id = request.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        response.status(400).send('Invalid user id');
        return;
    }
    User.findById(id, '_id first_name last_name location description occupation', function (err, user) {
        if (err) {
            response.status(500).send(JSON.stringify(err));
            return;
        }
        if (!user) {
            response.status(400).send('User not found');
            return;
        }
        response.json(user);
    });
});

app.get('/photosOfUser/:id', hasSessionRecord, function (request, response) {
    var id = request.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        response.status(400).send('Invalid user id');
        return;
    }
    User.findById(id, '_id', function (userErr, user) {
        if (userErr) {
            response.status(500).send(JSON.stringify(userErr));
            return;
        }
        if (!user) {
            response.status(400).send('User not found');
            return;
        }
        Photo.find({ user_id: id }, '_id user_id comments file_name date_time', function (err, photos) {
            if (err) {
                response.status(500).send(JSON.stringify(err));
                return;
            }
            var userIds = new Set();
            photos.forEach(function (photo) {
                photo.comments.forEach(function (comment) {
                    userIds.add(String(comment.user_id));
                });
            });
            User.find({ _id: { $in: Array.from(userIds) } }, '_id first_name last_name', function (commentUserErr, users) {
                if (commentUserErr) {
                    response.status(500).send(JSON.stringify(commentUserErr));
                    return;
                }
                var userMap = {};
                users.forEach(function (commentUser) {
                    userMap[String(commentUser._id)] = {
                        _id: commentUser._id,
                        first_name: commentUser.first_name,
                        last_name: commentUser.last_name
                    };
                });
                var result = photos.map(function (photo) {
                    return {
                        _id: photo._id,
                        user_id: photo.user_id,
                        file_name: photo.file_name,
                        date_time: photo.date_time,
                        comments: photo.comments.map(function (comment) {
                            return {
                                _id: comment._id,
                                comment: comment.comment,
                                date_time: comment.date_time,
                                user: userMap[String(comment.user_id)] || null
                            };
                        })
                    };
                });
                response.json(result);
            });
        });
    });
});

mongoConfig.connectMongo()
    .then(function () {
        var server = app.listen(3000, function () {
            var port = server.address().port;
            console.log('Listening at http://localhost:' + port + ' exporting the directory ' + __dirname);
        });
        return server;
    })
    .catch(function (err) {
        console.error('MongoDB connection failed:', err);
        process.exit(1);
    });
