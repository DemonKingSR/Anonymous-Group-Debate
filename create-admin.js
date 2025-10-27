#!/usr/bin/env node

// Script to create an admin user for the Anonymous Group Debate platform
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./app_api/model/user');

async function createAdmin() {
  try {
    // Connect to MongoDB
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/anonymous_group_debate';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    // Get admin details from command line or use defaults
    const email = process.argv[2] || 'admin@example.com';
    const password = process.argv[3] || 'admin123';
    const displayName = process.argv[4] || 'Admin User';

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      if (existingAdmin.role === 'admin') {
        console.log(`Admin user already exists: ${email}`);
        process.exit(0);
      } else {
        // Promote existing user to admin
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log(`✅ Promoted existing user to admin: ${email}`);
        process.exit(0);
      }
    }

    // Create new admin user
    const adminUser = new User({
      email,
      displayName,
      role: 'admin',
      isActive: true
    });

    await adminUser.setPassword(password);
    await adminUser.save();

    console.log('✅ Admin user created successfully!');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Password: ${password}`);
    console.log(`👤 Display Name: ${displayName}`);
    console.log(`🔗 Admin URL: http://localhost:4201/admin`);

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

// Usage information
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
🔧 Create Admin User Script

Usage:
  node create-admin.js [email] [password] [displayName]

Examples:
  node create-admin.js
  node create-admin.js admin@mysite.com mypassword "Site Admin"
  node create-admin.js john@example.com password123 "John Doe"

Default values:
  Email: admin@example.com
  Password: admin123
  Display Name: Admin User
  `);
  process.exit(0);
}

createAdmin();