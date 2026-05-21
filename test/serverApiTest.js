'use strict';


var assert = require('assert');
var http = require('http');
var async = require('async');
var _ = require('lodash');
var fs = require('fs')
var path = require('path');
var vm = require('vm');

function loadLab2Models() {
    var modelsPath = path.join(__dirname, '..', 'modelData', 'models.js');
    var source = fs.readFileSync(modelsPath, 'utf8');
    var commonJsSource = source.replace(/\nexport default models;\s*$/, '\nmodule.exports = models;\n');
    var sandbox = {module: {exports: {}}, exports: {}, require: require, console: console};
    vm.createContext(sandbox);
    new vm.Script(commonJsSource, {filename: 'models.js'}).runInContext(sandbox);
    return sandbox.module.exports;
}

var lab2models = loadLab2Models();

var port = 3000;
var host = 'localhost';

var userListProperties = ['first_name', 'last_name', '_id'];
var userDetailProperties = ['first_name', 'last_name', '_id',
    'location', 'description', 'occupation'];
var photoProperties = ['file_name', 'date_time', 'user_id', '_id'];
var commentProperties = ['comment', 'date_time', '_id', 'user'];

function assertEqualDates(d1, d2) {
    assert(new Date(d1).valueOf() === new Date(d2).valueOf());
}

function removeMongoProperties(model) {
    return model;
}

describe('Lab2 Photo App API - ', function () {

    describe('test using model data', function (done) {
        it ('webServer does not use model data', function(done) {
            fs.readFile("../webServer.js", function (err, data) {
                if (err) throw err;
                var regex = /\n\s*var lab2models = require\('\.\/modelData\/models\.js'\)\.default;/g;
                assert(!data.toString().match(regex), 
                    'webServer still contains reference to Lab2 models.');
                done();
            });
        })
    });

    describe('test /user/list', function (done) {
        var userList;
        var lab2Users = lab2models.userListModel();

        it('can get the list of user', function (done) {
            http.get({
                hostname: host,
                port: port,
                path: '/user/list'
            }, function (response) {
                var responseBody = '';
                response.on('data', function (chunk) {
                    responseBody += chunk;
                });

                response.on('end', function () {
                    assert.strictEqual(response.statusCode, 200, 'HTTP response status code not OK');
                    userList = JSON.parse(responseBody);
                    done();
                });
            });
        });

        it('is an array', function (done) {
            assert(Array.isArray(userList));
            done();
        });

        it('has the correct number elements', function (done) {
            assert.strictEqual(userList.length, lab2Users.length);
            done();
        });


        it('has an entry for each of the users', function (done) {
            async.each(lab2Users, function (realUser, callback) {
                var user = _.find(userList, {
                    first_name: realUser.first_name,
                    last_name: realUser.last_name
                });
                assert(user, 'could not find user ' + realUser.first_name + ' ' + realUser.last_name);
                assert.strictEqual(_.countBy(userList, '_id')[user._id], 1, 'Multiple users with id:' + user._id);
                var extraProps = _.difference(Object.keys(removeMongoProperties(user)), userListProperties);
                assert.strictEqual(extraProps.length, 0, 'user object has extra properties: ' + extraProps);
                callback();
            }, done);
        });

    });

    describe('test /user/:id', function (done) {
        var userList;
        var lab2Users = lab2models.userListModel();

        it('can get the list of user', function (done) {
            http.get({
                hostname: host,
                port: port,
                path: '/user/list'
            }, function (response) {
                var responseBody = '';
                response.on('data', function (chunk) {
                    responseBody += chunk;
                });

                response.on('end', function () {
                    assert.strictEqual(response.statusCode, 200, 'HTTP response status code not OK');
                    userList = JSON.parse(responseBody);
                    done();
                });
            });
        });

        it('can get each of the user detail with /user/:id', function (done) {
            async.each(lab2Users, function (realUser, callback) {
                var user = _.find(userList, {
                    first_name: realUser.first_name,
                    last_name: realUser.last_name
                });
                assert(user, 'could not find user ' + realUser.first_name + ' ' + realUser.last_name);
                var userInfo;
                var id = user._id;
                http.get({
                    hostname: host,
                    port: port,
                    path: '/user/' + id
                }, function (response) {
                    var responseBody = '';
                    response.on('data', function (chunk) {
                        responseBody += chunk;
                    });

                    response.on('end', function () {
                        userInfo = JSON.parse(responseBody);
                        assert.strictEqual(userInfo._id, id);
                        assert.strictEqual(userInfo.first_name, realUser.first_name);
                        assert.strictEqual(userInfo.last_name, realUser.last_name);
                        assert.strictEqual(userInfo.location, realUser.location);
                        assert.strictEqual(userInfo.description, realUser.description);
                        assert.strictEqual(userInfo.occupation, realUser.occupation);

                        var extraProps = _.difference(Object.keys(removeMongoProperties(userInfo)), userDetailProperties);
                        assert.strictEqual(extraProps.length, 0, 'user object has extra properties: ' + extraProps);
                        callback();
                    });
                });
            }, done);
        });

        it('can return a 400 status on an invalid user id', function (done) {
            http.get({
                hostname: host,
                port: port,
                path: '/user/1'
            }, function (response) {
                var responseBody = '';
                response.on('data', function (chunk) {
                    responseBody += chunk;
                });

                response.on('end', function () {
                    assert.strictEqual(response.statusCode, 400);
                    done();
                });
            });
        });

    });

    describe('test /photosOfUser/:id', function (done) {
        var userList;
        var lab2Users = lab2models.userListModel();

        it('can get the list of user', function (done) {
            http.get({
                hostname: host,
                port: port,
                path: '/user/list'
            }, function (response) {
                var responseBody = '';
                response.on('data', function (chunk) {
                    responseBody += chunk;
                });

                response.on('end', function () {
                    assert.strictEqual(response.statusCode, 200, 'HTTP response status code not OK');
                    userList = JSON.parse(responseBody);
                    done();
                });
            });
        });

        it('can get each of the user photos with /photosOfUser/:id', function (done) {
            async.each(lab2Users, function (realUser, callback) {
                var user = _.find(userList, {
                    first_name: realUser.first_name,
                    last_name: realUser.last_name
                });
                assert(user, 'could not find user ' + realUser.first_name + ' ' + realUser.last_name);
                var photos;
                var id = user._id;
                http.get({
                    hostname: host,
                    port: port,
                    path: '/photosOfUser/' + id
                }, function (response) {
                    var responseBody = '';
                    response.on('data', function (chunk) {
                        responseBody += chunk;
                    });
                    response.on('error', function (err) {
                        callback(err);
                    });

                    response.on('end', function () {
                        assert.strictEqual(response.statusCode, 200, 'HTTP response status code not OK');
                        photos = JSON.parse(responseBody);

                        var real_photos = lab2models.photoOfUserModel(realUser._id);

                        assert.strictEqual(real_photos.length, photos.length, 'wrong number of photos returned');
                        _.forEach(real_photos, function (real_photo) {
                            var matches = _.filter(photos, {file_name: real_photo.file_name});
                            assert.strictEqual(matches.length, 1, ' looking for photo ' +
                                real_photo.file_name);
                            var photo = matches[0];
                            var photoProps = photoProperties;
                            if (true) {
                                photoProps = photoProps.concat("comments");
                            }
                            var extraProps1 = _.difference(Object.keys(removeMongoProperties(photo)), photoProps);
                            assert.strictEqual(extraProps1.length, 0, 'photo object has extra properties: ' + extraProps1);
                            assert.strictEqual(photo.user_id, id);
                            assertEqualDates(photo.date_time, real_photo.date_time);
                            assert.strictEqual(photo.file_name, real_photo.file_name);

                            if (real_photo.comments) {
                                assert.strictEqual(photo.comments.length, real_photo.comments.length,
                                    'comments on photo ' + real_photo.file_name);

                                _.forEach(real_photo.comments, function (real_comment) {
                                    var comment = _.find(photo.comments, {comment: real_comment.comment});
                                    assert(comment);
                                    var extraProps2 = _.difference(Object.keys(removeMongoProperties(comment)), commentProperties);
                                    assert.strictEqual(extraProps2.length, 0, 'comment object has extra properties: ' + extraProps2);
                                    assertEqualDates(comment.date_time, real_comment.date_time);

                                    var extraProps3 = _.difference(Object.keys(removeMongoProperties(comment.user)), userListProperties);
                                    assert.strictEqual(extraProps3.length, 0, 'comment user object has extra properties: ' + extraProps3);
                                    assert.strictEqual(comment.user.first_name, real_comment.user.first_name);
                                    assert.strictEqual(comment.user.last_name, real_comment.user.last_name);
                                });
                            } else {
                                assert(!photo.comments || (photo.comments.length === 0));
                            }

                        });
                        callback();
                    });
                });
            }, function (err) {
                done();
            });
        });

        it('can return a 400 status on an invalid id to photosOfUser', function (done) {
            http.get({
                hostname: host,
                port: port,
                path: '/photosOfUser/1'
            }, function (response) {
                var responseBody = '';
                response.on('data', function (chunk) {
                    responseBody += chunk;
                });

                response.on('end', function () {
                    assert.strictEqual(response.statusCode, 400);
                    done();
                });
            });
        });
    });
});
