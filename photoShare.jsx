import React from 'react';
import ReactDOM from 'react-dom';
import { HashRouter, Route, Switch, Redirect } from 'react-router-dom';
import { Grid, Typography, Paper } from '@material-ui/core';
import './styles/main.css';

import TopBar from './components/topBar/TopBar';
import UserDetail from './components/userDetail/userDetail';
import UserList from './components/userList/userList';
import UserPhotos from './components/userPhotos/userPhotos';
import LoginRegister from './components/loginRegister/loginRegister';
import axiosClient, { setOnUnauthorized } from './lib/axiosClient';

class PhotoShare extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      userName: null,
      loginUser: null,
      photoIsUploaded: false,
      sessionChecked: false,
    };
  }

  componentDidMount() {
    setOnUnauthorized(this.handleSessionExpired);
    this.restoreSession();
  }

  componentWillUnmount() {
    setOnUnauthorized(null);
  }

  handleSessionExpired = () => {
    sessionStorage.removeItem('lab2LoginUser');
    this.setState({ loginUser: null, userName: null });
  };

  restoreSession() {
    axiosClient
      .get('/admin/current-user')
      .then((response) => {
        const loginUser = response.data;
        sessionStorage.setItem('lab2LoginUser', JSON.stringify(loginUser));
        this.setState({ loginUser, sessionChecked: true });
      })
      .catch(() => {
        sessionStorage.removeItem('lab2LoginUser');
        this.setState({ loginUser: null, sessionChecked: true });
      });
  }

  handleUserNameChange = userName => this.setState({ userName });

  handleLoginUserChange = loginUser => {
    if (loginUser) {
      sessionStorage.setItem('lab2LoginUser', JSON.stringify(loginUser));
    } else {
      sessionStorage.removeItem('lab2LoginUser');
    }
    this.setState({ loginUser });
  };

  handlePhotoUpload = () => {
    this.setState({ photoIsUploaded: true });
    this.setState({ photoIsUploaded: false });
  };

  renderMainRoutes() {
    const { loginUser, sessionChecked } = this.state;

    if (!sessionChecked) {
      return <Typography variant="h6">Loading...</Typography>;
    }

    return (
      <Switch>
        <Route path="/login-register">
          <LoginRegister
            onLoginUserChange={this.handleLoginUserChange}
            loginUser={loginUser}
          />
        </Route>
        <Route path="/users/:userId">
          {(props) => (
            <UserDetail
              {...props}
              onUserNameChange={this.handleUserNameChange}
              loginUser={loginUser}
            />
          )}
        </Route>
        <Route path="/photos/:userId">
          {(props) => (
            <UserPhotos
              {...props}
              onUserNameChange={this.handleUserNameChange}
              photoIsUploaded={this.state.photoIsUploaded}
              loginUser={loginUser}
            />
          )}
        </Route>
        <Route path="/users">
          {loginUser ? (
            <UserList loginUser={loginUser} />
          ) : (
            <Redirect to="/login-register" />
          )}
        </Route>
        <Route exact path="/">
          {loginUser ? (
            <Typography variant="h3">
              Welcome to my photosharing app!
            </Typography>
          ) : (
            <Redirect to="/login-register" />
          )}
        </Route>
      </Switch>
    );
  }

  render() {
    return (
      <HashRouter>
        <div>
          <Grid container spacing={8}>
            <Grid item xs={12}>
              <Route
                render={(props) => (
                  <TopBar
                    {...props}
                    onLoginUserChange={this.handleLoginUserChange}
                    onPhotoUpload={this.handlePhotoUpload}
                    userName={this.state.userName}
                    loginUser={this.state.loginUser}
                  />
                )}
              />
            </Grid>

            <div className="lab2-main-topbar-buffer" />

            <Grid item sm={3}>
              <Paper className="lab2-main-grid-item" elevation={3}>
                <UserList loginUser={this.state.loginUser} />
              </Paper>
            </Grid>

            <Grid item sm={9}>
              <Paper className="lab2-main-grid-item" elevation={3}>
                {this.renderMainRoutes()}
              </Paper>
            </Grid>
          </Grid>
        </div>
      </HashRouter>
    );
  }
}

ReactDOM.render(
  <PhotoShare />,
  document.getElementById('photoshareapp'),
);
