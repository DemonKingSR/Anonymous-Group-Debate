# 🔐 Admin Account Setup

## Default Admin Account

The application automatically creates a default admin account on first startup if no admin users exist.

### Default Credentials
- **Email:** `admin@debate.com`
- **Password:** `admin123`
- **Admin URL:** http://localhost:4201/admin

⚠️ **IMPORTANT:** Change these credentials immediately after first login!

## Customizing Default Admin

You can customize the default admin account by setting environment variables in your `.env` file:

```env
DEFAULT_ADMIN_EMAIL=your-admin@example.com
DEFAULT_ADMIN_PASSWORD=your-secure-password
DEFAULT_ADMIN_NAME=Your Admin Name
```

## Accessing the Admin Panel

1. **Start the application:**
   ```bash
   npm run dev  # Backend
   cd app_public && npm start  # Frontend
   ```

2. **Login with admin credentials:**
   - Go to http://localhost:4201/login
   - Use the admin email and password
   - You'll see an "Admin" link in the navigation

3. **Access admin dashboard:**
   - Click the "Admin" link in the navigation
   - Or go directly to http://localhost:4201/admin

## Admin Features

### 👥 User Management
- View all registered users
- Activate/deactivate user accounts
- Promote users to admin or demote to regular users
- Search and filter users by role and status

### ⭐ Review Moderation
- View all submitted reviews
- Approve or reject pending reviews
- Filter reviews by status (pending, approved, rejected)
- Add moderation notes when rejecting reviews

### 📊 Dashboard Statistics
- Total users, debates, and reviews
- Recent activity metrics
- Pending review count
- System health overview

### 📋 System Logs
- View system activity logs
- Monitor user actions
- Track administrative changes

## Creating Additional Admin Users

### Method 1: Through Admin Panel
1. Login as an existing admin
2. Go to Admin Dashboard → Users
3. Find the user you want to promote
4. Click "Make Admin"

### Method 2: Using the Script
```bash
node create-admin.js your-email@example.com your-password "Display Name"
```

### Method 3: Direct Database Access
```javascript
// Connect to MongoDB
mongosh

// Switch to the database
use anonymous_group_debate

// Promote a user to admin
db.users.updateOne(
  {email: "user@example.com"}, 
  {$set: {role: "admin"}}
)
```

## Security Best Practices

1. **Change Default Password:** Always change the default admin password
2. **Use Strong Passwords:** Use complex passwords for admin accounts
3. **Limit Admin Users:** Only promote trusted users to admin
4. **Regular Monitoring:** Check admin activity logs regularly
5. **Environment Variables:** Use environment variables for sensitive data

## Troubleshooting

### Can't Access Admin Panel
- Ensure you're logged in with an admin account
- Check that the user's role is set to "admin" in the database
- Verify the admin guard is working correctly

### Default Admin Not Created
- Check MongoDB connection
- Look for error messages in the server console
- Verify the User model is properly loaded

### Forgot Admin Password
- Use the `create-admin.js` script to reset
- Or update directly in MongoDB:
  ```javascript
  // You'll need to hash the password first
  db.users.updateOne(
    {email: "admin@debate.com"}, 
    {$set: {passwordHash: "new-hashed-password"}}
  )
  ```

## Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `DEFAULT_ADMIN_EMAIL` | `admin@debate.com` | Default admin email address |
| `DEFAULT_ADMIN_PASSWORD` | `admin123` | Default admin password |
| `DEFAULT_ADMIN_NAME` | `System Administrator` | Default admin display name |

---

**Need Help?** Check the application logs for detailed error messages and troubleshooting information.