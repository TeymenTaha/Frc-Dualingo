import styles from './Avatar.module.css';

interface AvatarProps {
  username: string;
  avatarUrl: string | null;
  size?: 'md' | 'lg';
}

/** Uploaded photo when available, otherwise the username's first letter. */
export function Avatar({ username, avatarUrl, size = 'md' }: AvatarProps) {
  const className = `${styles.avatar} ${styles[size]}`;
  if (avatarUrl) return <img src={avatarUrl} alt="" className={className} />;
  return (
    <span className={className} aria-hidden="true">
      {username.charAt(0).toUpperCase()}
    </span>
  );
}
