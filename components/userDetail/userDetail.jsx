import React from 'react';
import { Link, Redirect } from 'react-router-dom';
import { Button, Box, Grid, Typography } from '@material-ui/core';
import './userDetail.css';
import axios from '../../lib/axiosClient';

class UserDetail extends React.Component {
  constructor(props) {
    super(props);
    this.state = { user: null };
  }

  fetchUser(userId) {
    axios
      .get(`/user/${userId}`)
      .then((response) => {
        this.setState({ user: response.data });
        this.props.onUserNameChange(`${response.data.first_name} ${response.data.last_name}`);
      })
      .catch((error) => {
        console.log('Failed to load user detail', error.message);
      });
  }

  componentDidMount() {
    if (this.props.match.params.userId) {
      this.fetchUser(this.props.match.params.userId);
    }
  }

  componentDidUpdate(prevProps) {
    const prevUserId = prevProps.match.params.userId;
    const currUserId = this.props.match.params.userId;
    if (prevUserId !== currUserId && currUserId) {
      this.fetchUser(currUserId);
    }
  }

  render() {
    if (!this.props.loginUser) {
      return <Redirect to="/login-register" />;
    }

    return this.state.user ? (
      <Grid container>
        <Grid item xs={12}>
          <Typography color="textSecondary">Name:</Typography>
          <Typography variant="h6" gutterBottom>
            {`${this.state.user.first_name} ${this.state.user.last_name}`}
          </Typography>
          <Typography color="textSecondary">Description:</Typography>
          <Typography variant="h6" gutterBottom>
            {this.state.user.description}
          </Typography>
          <Typography color="textSecondary">Location:</Typography>
          <Typography variant="h6" gutterBottom>
            {this.state.user.location}
          </Typography>
          <Typography color="textSecondary">Occupation:</Typography>
          <Typography variant="h6" gutterBottom>
            {this.state.user.occupation}
          </Typography>
        </Grid>
        <Grid item xs={4} />
        <Grid item xs={4}>
          <Button
            size="large"
            to={`/photos/${this.state.user._id}`}
            component={Link}
            variant="contained"
            color="primary"
          >
            See Photos
          </Button>
        </Grid>
        <Grid item xs={4} />
      </Grid>
    ) : (
      <Box style={{ minWidth: 300 }}>
        Loading user detail...
      </Box>
    );
  }
}

export default UserDetail;
