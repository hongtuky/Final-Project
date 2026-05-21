import React from 'react';
import { AppBar, Toolbar, Typography, Button } from '@material-ui/core';
import { PhotoCamera } from '@material-ui/icons';
import './TopBar.css';
import axios from '../../lib/axiosClient';

class TopBar extends React.Component {
  constructor(props) {
    super(props);
    this.state = { version: null };
    this.uploadInput = null;
    this.abortController = null;
  }

  componentDidMount() {
    if (this.props.loginUser) {
      this.fetchVersion();
    }
  }

  componentDidUpdate(prevProps) {
    if (this.props.loginUser && !prevProps.loginUser) {
      this.fetchVersion();
    }
    if (!this.props.loginUser && prevProps.loginUser) {
      this.cancelFetch();
      this.setState({ version: null });
    }
  }

  componentWillUnmount() {
    this.cancelFetch();
  }

  cancelFetch() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  fetchVersion() {
    this.cancelFetch();
    this.abortController = new AbortController();
    axios
      .get('/test/info', { signal: this.abortController.signal })
      .then((response) => {
        this.setState({ version: response.data.__v });
      })
      .catch((e) => {
        if (e.name !== 'CanceledError' && e.code !== 'ERR_CANCELED') {
          console.log('Failed to load version:', e.message);
        }
      });
  }

  handleLogOut = () => {
    axios
      .post('/admin/logout')
      .then((response) => {
        if (response.status === 200) {
          this.props.onLoginUserChange(null);
        }
      })
      .catch((e) => console.log('Logout error:', e.message));
  };

  handlePhotoSubmit = (e) => {
    e.preventDefault();
    if (!this.uploadInput || this.uploadInput.files.length === 0) {
      return;
    }
    const domForm = new FormData();
    domForm.append('uploadedphoto', this.uploadInput.files[0]);
    axios
      .post('/photos/new', domForm)
      .then((response) => {
        if (response.status === 200) {
          this.props.onPhotoUpload();
          this.uploadInput.value = '';
        }
      })
      .catch((error) => console.log('Photo upload error:', error));
  };

  render() {
    const { loginUser, userName, match } = this.props;
    const path = match ? match.path : '';

    return (
      <AppBar className="lab2-topbar-appBar" position="fixed">
        <Toolbar style={{ width: '100%' }}>
          <Typography variant="h5" style={{ minWidth: 120 }}>
            PhotoShare
          </Typography>

          {!loginUser ? (
            <Typography
              variant="h5"
              style={{
                flexGrow: 1,
                textAlign: 'center',
              }}
            >
              Please Login
            </Typography>
          ) : (
            <>
              <Typography variant="h6" style={{ marginLeft: 16, marginRight: 16 }}>
                Hi {loginUser.first_name}
              </Typography>
              <Typography variant="h5" style={{ flexGrow: 1, textAlign: 'center' }}>
                Ver: {this.state.version}
              </Typography>
              <Typography variant="h5" style={{ flexGrow: 1, textAlign: 'center' }}>
                {path.includes('/photos/') && 'Photos of '}
                {path.includes('/users/') && 'Info of '}
                {match && match.params.userId && userName}
              </Typography>
              <form onSubmit={this.handlePhotoSubmit} style={{ display: 'inline' }}>
                <input
                  type="file"
                  accept="image/*"
                  ref={(ref) => { this.uploadInput = ref; }}
                  style={{ display: 'none' }}
                  id="uploadPhotoInput"
                  onChange={this.handlePhotoSubmit}
                />
                <label htmlFor="uploadPhotoInput">
                  <Button component="span" color="inherit" startIcon={<PhotoCamera />}>
                    Add Photo
                  </Button>
                </label>
              </form>
              <Button color="inherit" onClick={this.handleLogOut}>
                Logout
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>
    );
  }
}

export default TopBar;
