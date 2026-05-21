import * as React from 'react';
import { Link } from 'react-router-dom';
import { List, ListItem, ListItemText } from '@material-ui/core';
import './userList.css';
import axios from '../../lib/axiosClient';

class UserList extends React.Component {
  constructor(props) {
    super(props);
    this.state = { users: null };
    this.abortController = null;
  }

  fetchUsers() {
    this.cancelFetch();
    this.abortController = new AbortController();
    axios
      .get('/user/list', { signal: this.abortController.signal })
      .then((response) => {
        this.setState({ users: response.data });
      })
      .catch((error) => {
        if (error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') {
          console.log('Failed to load user list', error.message);
        }
      });
  }

  componentDidMount() {
    if (this.props.loginUser) {
      this.fetchUsers();
    }
  }

  componentDidUpdate(prevProps) {
    if (this.props.loginUser !== prevProps.loginUser && this.props.loginUser) {
      this.fetchUsers();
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

  render() {
    let userList;

    if (this.state.users && this.props.loginUser) {
      userList = this.state.users.map((user) => (
        <ListItem
          to={`/users/${user._id}`}
          component={Link}
          key={user._id}
          divider
          button
        >
          <ListItemText primary={`${user.first_name} ${user.last_name}`} />
        </ListItem>
      ));
    } else if (this.props.loginUser) {
      userList = <ListItem>Loading user list...</ListItem>;
    }

    return <List component="nav">{userList}</List>;
  }
}

export default UserList;
