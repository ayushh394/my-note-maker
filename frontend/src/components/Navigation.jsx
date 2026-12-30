
import React from 'react';
import { Link } from 'react-router-dom';
import styles from './navigation.module.css';
import HomeIcon from '@mui/icons-material/Home';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';

export default function Navigation({
  id = '',
  title = '✦ Dodo Note Maker',
  login = false
}) {
  return (
    <nav className={styles.nav}>
      <div className={styles.logo}>
        <p className={styles.title}>
          {title || '♡ Dodo Note Maker'}
        </p>
      </div>

      <ul className={styles.navList}>
        <li>
          <Link to="/" className={styles.listItem}>
            <HomeIcon />
            Home
          </Link>
        </li>

        <li>
          <Link
            to={login ? `/profile/${id}` : '/login'}
            className={styles.listItem}
          >
            <AccountCircleIcon />
            {login ? 'Profile' : 'Login'}
          </Link>
        </li>
      </ul>
    </nav>
  );
}
