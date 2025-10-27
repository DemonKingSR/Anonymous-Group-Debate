const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/anonymous_group_debate';

mongoose.set('strictQuery', true);
mongoose
  .connect(uri)
  .then(() => {
    console.log('MongoDB connected');
    createDefaultAdmin();
  })
  .catch((err) => console.error('MongoDB connection error', err));

require('./user');
require('./debate');
require('./reply');
require('./vote');
require('./review');

// Create default admin user if it doesn't exist
async function createDefaultAdmin() {
  try {
    const User = mongoose.model('User');
    
    // Check if any admin user exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    
    if (!existingAdmin) {
      // Get admin credentials from environment or use defaults
      const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@debate.com';
      const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
      const adminName = process.env.DEFAULT_ADMIN_NAME || 'System Administrator';
      
      // Create default admin user
      const defaultAdmin = new User({
        email: adminEmail,
        displayName: adminName,
        role: 'admin',
        isActive: true
      });
      
      await defaultAdmin.setPassword(adminPassword);
      await defaultAdmin.save();
      
      console.log('✅ Default admin account created:');
      console.log(`   📧 Email: ${adminEmail}`);
      console.log(`   🔑 Password: ${adminPassword}`);
      console.log('   🔗 Admin URL: http://localhost:4201/admin');
      console.log('   ⚠️  Please change the password after first login!');
    } else {
      console.log('ℹ️  Admin account already exists, skipping default admin creation');
    }
  } catch (error) {
    console.error('❌ Error creating default admin:', error.message);
  }
}
