#!/usr/bin/env node

// Quick test script to verify admin account creation
require('dotenv').config();
const mongoose = require('mongoose');

async function testAdminCreation() {
  try {
    // Connect to MongoDB
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/anonymous_group_debate';
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Load the User model
    require('./app_api/model/user');
    const User = mongoose.model('User');

    // Check for admin users
    const adminUsers = await User.find({ role: 'admin' });
    
    console.log(`\n📊 Admin Users Found: ${adminUsers.length}`);
    
    if (adminUsers.length > 0) {
      console.log('\n👥 Admin Accounts:');
      adminUsers.forEach((admin, index) => {
        console.log(`   ${index + 1}. ${admin.email} (${admin.displayName})`);
        console.log(`      Status: ${admin.isActive ? 'Active' : 'Inactive'}`);
        console.log(`      Created: ${admin.createdAt}`);
      });
    } else {
      console.log('\n⚠️  No admin users found!');
      console.log('   The default admin will be created when you start the server.');
    }

    console.log('\n🔗 Access URLs:');
    console.log('   Frontend: http://localhost:4201');
    console.log('   Admin Panel: http://localhost:4201/admin');
    console.log('   Login: http://localhost:4201/login');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

testAdminCreation();