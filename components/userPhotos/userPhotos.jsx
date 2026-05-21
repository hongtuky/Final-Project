import React from 'react';
import { Link, Redirect } from 'react-router-dom';
import {
  List, Divider, Typography, Grid, Avatar, Card, CardHeader, CardMedia, CardContent
} from '@material-ui/core';
import './userPhotos.css';
import axios from '../../lib/axiosClient';
import CommentDialog from '../commentDialog/commentDialog';

class UserPhotos extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      photos: null,
      user: null,
    };
  }

  fetchPhotosAndUser() {
    const userId = this.props.match.params.userId;
    axios
      .get(`/photosOfUser/${userId}`)
      .then((response) => {
        this.setState({ photos: response.data });
      })
      .catch((error) => {
        console.log('Failed to load photos:', error.message);
      });

    axios
      .get(`/user/${userId}`)
      .then((response) => {
        this.setState({ user: response.data });
        this.props.onUserNameChange(`${response.data.first_name} ${response.data.last_name}`);
      })
      .catch((error) => {
        console.log('Failed to load user:', error.message);
      });
  }

  handleCommentSubmit = () => {
    this.fetchPhotosAndUser();
  };

  componentDidMount() {
    if (this.props.match.params.userId) {
      this.fetchPhotosAndUser();
    }
  }

  componentDidUpdate(prevProps) {
    const prevUserId = prevProps.match.params.userId;
    const currUserId = this.props.match.params.userId;
    if (prevUserId !== currUserId && currUserId) {
      this.fetchPhotosAndUser();
    }
    if (prevProps.photoIsUploaded !== this.props.photoIsUploaded && this.props.photoIsUploaded) {
      this.fetchPhotosAndUser();
    }
  }

  render() {
    if (!this.props.loginUser) {
      return <Redirect to="/login-register" />;
    }

    if (!this.state.user) {
      return <p>Loading...</p>;
    }

    return this.state.photos ? (
      <Grid container spacing={3} justifyContent="flex-start">
        {this.state.photos.map((photo) => (
          <Grid item xs={6} key={photo._id}>
            <Card variant="outlined">
              <CardHeader
                avatar={(
                  <Avatar style={{ backgroundColor: '#FF7F50' }}>
                    {this.state.user.first_name[0]}
                  </Avatar>
                )}
                title={(
                  <Link to={`/users/${this.state.user._id}`}>
                    {`${this.state.user.first_name} ${this.state.user.last_name}`}
                  </Link>
                )}
                subheader={photo.date_time}
              />
              <CardMedia
                component="img"
                image={`./images/${photo.file_name}`}
                alt="Author post"
              />
              <CardContent>
                {photo.comments && photo.comments.length > 0 && (
                  <Typography variant="subtitle1">
                    Comments:
                    <Divider />
                  </Typography>
                )}
                {photo.comments && photo.comments.map((c) => (
                  <List key={c._id}>
                    <Typography variant="subtitle2">
                      <Link to={`/users/${c.user._id}`}>
                        {`${c.user.first_name} ${c.user.last_name}`}
                      </Link>
                    </Typography>
                    <Typography variant="caption" color="textSecondary" gutterBottom>
                      {c.date_time}
                    </Typography>
                    <Typography variant="body1">
                      {`"${c.comment}"`}
                    </Typography>
                  </List>
                ))}
                <CommentDialog
                  onCommentSumbit={this.handleCommentSubmit}
                  photo_id={photo._id}
                />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    ) : (
      <div>Loading photos...</div>
    );
  }
}

export default UserPhotos;
