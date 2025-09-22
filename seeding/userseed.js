import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../model/user.model.js'; // Adjust path as needed
import 'dotenv/config'; // For environment variables

// Sample users for each role in the blog workflow
const users = [
  // Blog Idea Givers
  {
    name: "Alice Johnson",
    email: "alice.johnson@blogflow.com",
    password: "IdeaGiver@123",
    role: "BlogIdeaGiver",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Robert Chen",
    email: "robert.chen@blogflow.com",
    password: "IdeaGiver@124",
    role: "BlogIdeaGiver",
    isActive: true,
    forcePasswordChange: true
  },

  // Blog Assigners
  {
    name: "Sarah Williams",
    email: "sarah.williams@blogflow.com",
    password: "Assigner@123",
    role: "BlogAssigner",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Michael Davis",
    email: "michael.davis@blogflow.com",
    password: "Assigner@124",
    role: "BlogAssigner",
    isActive: true,
    forcePasswordChange: true
  },

  // Blog Writers
  {
    name: "Emma Thompson",
    email: "emma.thompson@blogflow.com",
    password: "Writer@123",
    role: "BlogWriter",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "James Rodriguez",
    email: "james.rodriguez@blogflow.com",
    password: "Writer@124",
    role: "BlogWriter",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Lisa Wang",
    email: "lisa.wang@blogflow.com",
    password: "Writer@125",
    role: "BlogWriter",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "David Kumar",
    email: "david.kumar@blogflow.com",
    password: "Writer@126",
    role: "BlogWriter",
    isActive: true,
    forcePasswordChange: true
  },

  // Cluster Reviewers
  {
    name: "Jennifer Miller",
    email: "jennifer.miller@blogflow.com",
    password: "ClusterRev@123",
    role: "BlogClusterReviewer",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Mark Anderson",
    email: "mark.anderson@blogflow.com",
    password: "ClusterRev@124",
    role: "BlogClusterReviewer",
    isActive: true,
    forcePasswordChange: true
  },

  // Reviewer 1
  {
    name: "Amanda Foster",
    email: "amanda.foster@blogflow.com",
    password: "Reviewer1@123",
    role: "BlogReviewer1",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Ryan Mitchell",
    email: "ryan.mitchell@blogflow.com",
    password: "Reviewer1@124",
    role: "BlogReviewer1",
    isActive: true,
    forcePasswordChange: true
  },

  // Reviewer 2
  {
    name: "Jessica Taylor",
    email: "jessica.taylor@blogflow.com",
    password: "Reviewer2@123",
    role: "BlogReviewer2",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Daniel Brown",
    email: "daniel.brown@blogflow.com",
    password: "Reviewer2@124",
    role: "BlogReviewer2",
    isActive: true,
    forcePasswordChange: true
  },

  // Designers
  {
    name: "Sophia Martinez",
    email: "sophia.martinez@blogflow.com",
    password: "Designer@123",
    role: "BlogDesigner",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Alex Turner",
    email: "alex.turner@blogflow.com",
    password: "Designer@124",
    role: "BlogDesigner",
    isActive: true,
    forcePasswordChange: true
  },

  // Image Reviewers
  {
    name: "Rachel Green",
    email: "rachel.green@blogflow.com",
    password: "ImageRev@123",
    role: "BlogImageReviewer",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Tom Wilson",
    email: "tom.wilson@blogflow.com",
    password: "ImageRev@124",
    role: "BlogImageReviewer",
    isActive: true,
    forcePasswordChange: true
  },

  // Final Reviewers
  {
    name: "Grace Lee",
    email: "grace.lee@blogflow.com",
    password: "FinalRev@123",
    role: "BlogFinalReviewer",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Nathan Clark",
    email: "nathan.clark@blogflow.com",
    password: "FinalRev@124",
    role: "BlogFinalReviewer",
    isActive: true,
    forcePasswordChange: true
  },

  // Publishers
  {
    name: "Olivia Scott",
    email: "olivia.scott@blogflow.com",
    password: "Publisher@123",
    role: "BlogPublisher",
    isActive: true,
    forcePasswordChange: true
  },
  {
    name: "Kevin Adams",
    email: "kevin.adams@blogflow.com",
    password: "Publisher@124",
    role: "BlogPublisher",
    isActive: true,
    forcePasswordChange: true
  }
];

// Seeder function
const seedUsers = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || "mongodb+srv://viraj:viraj@cluster0.pdygn2j.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0", {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('Connected to MongoDB');

    // Check existing users
    const existingUsersCount = await User.countDocuments();
    console.log(`Found ${existingUsersCount} existing users`);

    // Option 1: Clear all and start fresh (uncomment if you want this)
    // console.log('Clearing existing users...');
    // await User.deleteMany({});

    // Find existing admin user to set as creator (required for createdBy field)
    let adminUser = await User.findOne({ role: 'Admin' });
    if (!adminUser) {
      console.log('No admin user found. You need an admin user as creator.');
      console.log('Please create an admin user first, or uncomment the deleteMany line to start fresh.');
      process.exit(1);
    }

    console.log(`Using admin: ${adminUser.name} (${adminUser.email}) as creator`);

    // Create other users with admin as creator (skip duplicates)
    const createdUsers = [];
    const skippedUsers = [];
    
    for (const userData of users) {
      userData.createdBy = adminUser._id;
      
      try {
        // Check if user already exists
        const existingUser = await User.findOne({ email: userData.email });
        if (existingUser) {
          skippedUsers.push(userData);
          console.log(`⚠️  Skipped ${userData.email} - already exists`);
          continue;
        }
        
        const newUser = await User.create(userData);
        createdUsers.push(newUser);
        console.log(`✅ Created ${userData.name} (${userData.email})`);
      } catch (error) {
        if (error.code === 11000) {
          skippedUsers.push(userData);
          console.log(`⚠️  Skipped ${userData.email} - duplicate key error`);
        } else {
          console.error(`❌ Error creating ${userData.email}:`, error.message);
        }
      }
    }
    
    console.log(`\n📊 Seeding Summary:`);
    console.log(`✅ Successfully created: ${createdUsers.length} new users`);
    console.log(`⚠️  Skipped (already exist): ${skippedUsers.length} users`);
    console.log(`👥 Total users in database: ${await User.countDocuments()}`);
    
    // Get all users and display by role
    const allUsers = await User.find({}).select('name email role');
    const usersByRole = {};
    
    allUsers.forEach(user => {
      if (!usersByRole[user.role]) {
        usersByRole[user.role] = [];
      }
      usersByRole[user.role].push({
        name: user.name,
        email: user.email
      });
    });

    // Print current database state
    console.log(`\n👥 Current Users by Role:`);
    Object.keys(usersByRole).forEach(role => {
      console.log(`\n${role} (${usersByRole[role].length} users):`);
      usersByRole[role].forEach(user => {
        console.log(`  - ${user.name} (${user.email})`);
      });
    });

    if (createdUsers.length > 0) {
      console.log('\n📋 New User Login Credentials:');
      console.log('================================');
      console.log('Password patterns for new users:');
      console.log('- IdeaGiver@123/124, Assigner@123/124, Writer@123/124/125/126');
      console.log('- ClusterRev@123/124, Reviewer1@123/124, Reviewer2@123/124');
      console.log('- Designer@123/124, ImageRev@123/124, FinalRev@123/124');
      console.log('- Publisher@123/124');
      console.log('(All new users require password change on first login)');
    }

    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding users:', error);
    process.exit(1);
  }
};

// Run seeder if this file is executed directly
const isMainModule = import.meta.url === `file://${process.argv[1]}` || 
                     import.meta.url.endsWith('userseed.js');

if (isMainModule) {
  console.log('Starting user seeder...');
  seedUsers();
} else {
  console.log('Module imported, not running seeder');
}

export default seedUsers;