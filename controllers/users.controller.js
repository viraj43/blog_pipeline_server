import User from "../model/user.model.js";
import Blog from "../model/blog.model.js";

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin only)
export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, isActive, search } = req.query;

    // Build query object
    const query = {};

    // Filter by role
    if (role) {
      query.role = role;
    }

    // Filter by active status
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Search by name or email
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate skip value for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get users with pagination
    const users = await User.find(query)
      .populate('createdBy', 'name email')
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count for pagination
    const totalUsers = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalUsers / parseInt(limit)),
          totalUsers,
          hasNextPage: parseInt(page) < Math.ceil(totalUsers / parseInt(limit)),
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error getting users:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


// @desc    Get single user by ID
// @route   GET /api/users/:id
// @access  Private
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    // Find user by ID
    const user = await User.findById(id)
      .populate('createdBy', 'name email')
      .select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Check if user can access this profile
    // Users can view their own profile, admins can view any profile
    if (req.user.role !== 'Admin' && req.user._id.toString() !== id) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only view your own profile."
      });
    }

    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: user
    });

  } catch (error) {
    console.error("Error getting user:", error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Update user
// @route   PATCH /api/users/:id
// @access  Private
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, isActive, forcePasswordChange } = req.body;

    // Find user
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Check permissions
    const isAdmin = req.user.role === 'Admin';
    const isOwnProfile = req.user._id.toString() === id;

    // Non-admins can only update their own profile (limited fields)
    if (!isAdmin && !isOwnProfile) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    // Build update object based on permissions
    const updateData = {};

    // Fields that users can update on their own profile
    if (name) updateData.name = name.trim();
    
    // Fields only admins can update
    if (isAdmin) {
      if (email) updateData.email = email.toLowerCase().trim();
      if (role) {
        const validRoles = [
          "Admin", "BlogIdeaGiver", "BlogAssigner", "BlogWriter",
          "BlogReviewer1", "BlogReviewer2", "BlogDesigner", 
          "BlogImageReviewer", "BlogPublisher"
        ];
        
        if (!validRoles.includes(role)) {
          return res.status(400).json({
            success: false,
            message: "Invalid role specified"
          });
        }
        updateData.role = role;
      }
      
      if (typeof isActive === 'boolean') updateData.isActive = isActive;
      if (typeof forcePasswordChange === 'boolean') updateData.forcePasswordChange = forcePasswordChange;
    }

    // Check if email is being changed and if it already exists
    if (updateData.email && updateData.email !== user.email) {
      const existingUser = await User.findOne({ email: updateData.email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Email already exists"
        });
      }
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email').select('-password');

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: updatedUser
    });

  } catch (error) {
    console.error("Error updating user:", error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Soft delete user (deactivate)
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Find user
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Prevent admin from deleting themselves
    if (req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account"
      });
    }

    // Soft delete by setting isActive to false
    const deletedUser = await User.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      message: "User deactivated successfully",
      data: deletedUser
    });

  } catch (error) {
    console.error("Error deleting user:", error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Get all available roles
// @route   GET /api/users/roles
// @access  Private
const roles = [
  {
    value: "Admin",
    label: "Administrator", 
    description: "Full system access and user management"
  },
  {
    value: "BlogIdeaGiver",
    label: "Blog Idea Giver",
    description: "Provides blog ideas and suggestions"
  },
  {
    value: "BlogAssigner",
    label: "Blog Assigner",
    description: "Assigns blog tasks to writers"
  },
  {
    value: "BlogClusterReviewer",
    label: "Blog Cluster Reviewer", 
    description: "Reviews blog cluster sheets and content structure"
  },
  {
    value: "BlogFinalReviewer",
    label: "Blog Final Reviewer",
    description: "Final review before publishing approval"
  },
  {
    value: "BlogWriter",
    label: "Blog Writer",
    description: "Creates blog content"
  },
  {
    value: "BlogReviewer1", 
    label: "Blog Reviewer 1",
    description: "First level blog content review"
  },
  {
    value: "BlogReviewer2",
    label: "Blog Reviewer 2", 
    description: "Second level blog content review"
  },
  {
    value: "BlogDesigner",
    label: "Blog Designer",
    description: "Designs blog layouts and graphics"
  },
  {
    value: "BlogImageReviewer",
    label: "Blog Image Reviewer",
    description: "Reviews and approves blog images"
  },
  {
    value: "BlogPublisher",
    label: "Blog Publisher",
    description: "Publishes approved blog content"
  }
];

// Add this method to your existing userController.js file

// @desc    Get users grouped by role for assignment
// @route   GET /api/v1/user/by-role
// @access  Private (Admin, BlogAssigner)
export const getUsersByRole = async (req, res) => {
  try {
    // Check permissions
    if (!["Admin", "BlogAssigner"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only Admins and Blog Assigners can view users by role"
      });
    }
    // Get all active users with blog-related roles
    const users = await User.find({ 
      isActive: true,
      role: { 
        $in: [
          'BlogWriter',
          'BlogClusterReviewer', 
          'BlogReviewer1',
          'BlogReviewer2',
          'BlogDesigner',
          'BlogImageReviewer',
          'BlogFinalReviewer',
          'BlogPublisher'
        ] 
      }
    }).select('name email role createdAt lastLogin').sort('name');

    // Group users by role
    const usersByRole = {
      BlogWriter: [],
      BlogClusterReviewer: [],
      BlogReviewer1: [],
      BlogReviewer2: [],
      BlogDesigner: [],
      BlogImageReviewer: [],
      BlogFinalReviewer: [],
      BlogPublisher: []
    };

    // Get current workload for each user (optional - shows how many active blogs they have)
    const workloadPromises = users.map(async (user) => {
      const roleFieldMap = {
        'BlogWriter': 'writer',
        'BlogClusterReviewer': 'clusterReviewer',
        'BlogReviewer1': 'reviewer1',
        'BlogReviewer2': 'reviewer2',
        'BlogDesigner': 'designer',
        'BlogImageReviewer': 'imageReviewer',
        'BlogFinalReviewer': 'finalReviewer',
        'BlogPublisher': 'publisher'
      };

      const fieldName = roleFieldMap[user.role];
      let workload = 0;

      if (fieldName) {
        // Count active blogs assigned to this user
        workload = await Blog.countDocuments({
          [fieldName]: user._id,
          isActive: true,
          status: { $nin: ['published', 'archived'] }
        });
      }

      return {
        ...user.toObject(),
        currentWorkload: workload
      };
    });

    const usersWithWorkload = await Promise.all(workloadPromises);

    // Group users by role with workload info
    usersWithWorkload.forEach(user => {
      if (usersByRole[user.role]) {
        usersByRole[user.role].push(user);
      }
    });

    // Calculate summary statistics
    const summary = {
      totalUsers: users.length,
      roleDistribution: Object.keys(usersByRole).reduce((acc, role) => {
        acc[role] = usersByRole[role].length;
        return acc;
      }, {}),
      averageWorkload: usersWithWorkload.length > 0 
        ? (usersWithWorkload.reduce((sum, user) => sum + user.currentWorkload, 0) / usersWithWorkload.length).toFixed(2)
        : 0
    };

    res.status(200).json({
      success: true,
      message: "Users grouped by role retrieved successfully",
      data: {
        usersByRole,
        summary
      }
    });

  } catch (error) {
    console.error("Error getting users by role:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};