import Blog from "../model/blog.model.js";
import User from "../model/user.model.js";

// @desc    Get all blogs with role-based filtering
// @route   GET /api/v1/blogs
// @access  Private
export const getAllBlogs = async (req, res) => {
  try {

    const { page = 1, limit = 10, status, search, writer, reviewer1, reviewer2 } = req.query;
    const user = req.user;

    // Build query based on user role
    let query = { isActive: true };

    // Updated role-based filtering for new workflow
    switch (user.role) {
      case "BlogWriter":
        query.writer = user._id;
        if (!status) query.status = { $in: ["assigned", "cluster_pending", "cluster_rejected", "content_pending", "review1_rejected", "review2_rejected", "final_review_rejected"] };
        break;
      case "BlogClusterReviewer":
        query.clusterReviewer = user._id;
        if (!status) query.status = { $in: ["cluster_review_pending"] };
        break;
      case "BlogReviewer1":
        query.reviewer1 = user._id;
        if (!status) query.status = { $in: ["review1_pending"] };
        break;
      case "BlogReviewer2":
        query.reviewer2 = user._id;
        if (!status) query.status = { $in: ["review2_pending"] };
        break;
      case "BlogDesigner":
        query.designer = user._id;
        if (!status) query.status = { $in: ["design_pending", "image_review_rejected"] };
        break;
      case "BlogImageReviewer":
        query.imageReviewer = user._id;
        if (!status) query.status = { $in: ["image_review_pending"] };
        break;
      case "BlogFinalReviewer":
        query.finalReviewer = user._id;
        if (!status) query.status = { $in: ["final_review_pending"] };
        break;
      case "BlogPublisher":
        query.publisher = user._id;
        if (!status) query.status = { $in: ["ready_to_publish"] };
        break;
      case "BlogIdeaGiver":
        query.ideaGiver = user._id;
        break;
      case "BlogAssigner":
        // Assigners can see blogs that need their decisions
        if (!status) query.status = { $in: ["idea", "assigned", "cluster_approved", "review1_approved", "review2_approved", "design_completed", "image_review_approved", "final_review_approved"] };
        break;
      case "Admin":
        // Admin sees everything, no additional filtering
        break;
      default:
        // Default: only see own created blogs
        query.createdBy = user._id;
    }

    // Additional filters
    if (status) query.status = status;
    if (writer) query.writer = writer;
    if (reviewer1) query.reviewer1 = reviewer1;
    if (reviewer2) query.reviewer2 = reviewer2;

    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { excerpt: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
        { categories: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Fetch blogs with updated population
    const blogs = await Blog.find(query)
      .populate('writer', 'name email')
      .populate('clusterReviewer', 'name email')
      .populate('reviewer1', 'name email')
      .populate('reviewer2', 'name email')
      .populate('designer', 'name email')
      .populate('imageReviewer', 'name email')
      .populate('finalReviewer', 'name email')
      .populate('publisher', 'name email')
      .populate('createdBy', 'name email')
      .populate('ideaGiver', 'name email')
      .populate('assigner', 'name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalBlogs = await Blog.countDocuments(query);

    res.status(200).json({
      success: true,
      message: "Blogs retrieved successfully",
      data: {
        blogs,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalBlogs / parseInt(limit)),
          totalBlogs,
          hasNextPage: parseInt(page) < Math.ceil(totalBlogs / parseInt(limit)),
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error getting blogs:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Create new blog
// @route   POST /api/v1/blogs
// @access  Private (Admin, BlogIdeaGiver)
export const createBlog = async (req, res) => {
  try {
    const {
      title,
      excerpt,
      clusterSheet,
      content,
      cluster,
      tags,
      categories,
      expectedDeadline,
      finalDeadline,
      isUrgent,
      seoTitle,
      seoDescription,
      seoKeywords
    } = req.body;

    // Check permissions
    if (!["Admin", "BlogIdeaGiver", "BlogAssigner"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only Admins, Blog Idea Givers, and Blog Assigners can create blogs"
      });
    }

    // Validation
    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Title is required"
      });
    }

    // Create blog with updated fields
    const blogData = {
      title: title.trim(),
      excerpt: excerpt?.trim(),
      clusterSheet: clusterSheet?.trim(),
      content: content?.trim(),
      cluster,
      tags: tags || [],
      categories: categories || [],
      expectedDeadline,
      finalDeadline,
      isUrgent: isUrgent || false,
      seoTitle: seoTitle?.trim(),
      seoDescription: seoDescription?.trim(),
      seoKeywords: seoKeywords || [],
      status: "idea",
      createdBy: req.user._id,
      lastModifiedBy: req.user._id
    };

    // Set idea giver if user is BlogIdeaGiver
    if (req.user.role === "BlogIdeaGiver") {
      blogData.ideaGiver = req.user._id;
    }

    const blog = await Blog.create(blogData);

    // Add to workflow history
    await blog.addWorkflowHistory("idea_created", req.user._id, "Blog idea created");

    // Populate and return
    const populatedBlog = await Blog.findById(blog._id)
      .populate('createdBy', 'name email')
      .populate('ideaGiver', 'name email');

    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      data: populatedBlog
    });

  } catch (error) {
    console.error("Error creating blog:", error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Get single blog by ID
// @route   GET /api/v1/blogs/:id
// @access  Private
export const getBlogById = async (req, res) => {
  try {
    const { id } = req.params;

    const blog = await Blog.findById(id)
      .populate('writer', 'name email')
      .populate('clusterReviewer', 'name email')
      .populate('reviewer1', 'name email')
      .populate('reviewer2', 'name email')
      .populate('designer', 'name email')
      .populate('imageReviewer', 'name email')
      .populate('finalReviewer', 'name email')
      .populate('publisher', 'name email')
      .populate('createdBy', 'name email')
      .populate('ideaGiver', 'name email')
      .populate('assigner', 'name email')
      .populate('workflowHistory.performedBy', 'name email');

    if (!blog || !blog.isActive) {
      return res.status(404).json({
        success: false,
        message: "Blog not found"
      });
    }

    // Updated permission check for new roles
    const user = req.user;
    const canView =
      user.role === "Admin" ||
      blog.createdBy._id.toString() === user._id.toString() ||
      blog.writer?._id.toString() === user._id.toString() ||
      blog.clusterReviewer?._id.toString() === user._id.toString() ||
      blog.reviewer1?._id.toString() === user._id.toString() ||
      blog.reviewer2?._id.toString() === user._id.toString() ||
      blog.designer?._id.toString() === user._id.toString() ||
      blog.imageReviewer?._id.toString() === user._id.toString() ||
      blog.finalReviewer?._id.toString() === user._id.toString() ||
      blog.publisher?._id.toString() === user._id.toString() ||
      blog.ideaGiver?._id.toString() === user._id.toString() ||
      blog.assigner?._id.toString() === user._id.toString();

    if (!canView) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    res.status(200).json({
      success: true,
      message: "Blog retrieved successfully",
      data: blog
    });

  } catch (error) {
    console.error("Error getting blog:", error);
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: "Invalid blog ID"
      });
    }
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Update blog
// @route   PATCH /api/v1/blogs/:id
// @access  Private
export const updateBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const blog = await Blog.findById(id);
    if (!blog || !blog.isActive) {
      return res.status(404).json({
        success: false,
        message: "Blog not found"
      });
    }

    // Updated permissions for new workflow
    const canEdit =
      user.role === "Admin" ||
      (user.role === "BlogWriter" && blog.writer?.toString() === user._id.toString() &&
        ["assigned", "cluster_pending", "cluster_rejected", "content_pending", "review1_rejected", "review2_rejected", "final_review_rejected"].includes(blog.status)) ||
      (user.role === "BlogClusterReviewer" && blog.clusterReviewer?.toString() === user._id.toString() &&
        blog.status === "cluster_review_pending") ||
      (user.role === "BlogReviewer1" && blog.reviewer1?.toString() === user._id.toString() &&
        blog.status === "review1_pending") ||
      (user.role === "BlogReviewer2" && blog.reviewer2?.toString() === user._id.toString() &&
        blog.status === "review2_pending") ||
      (user.role === "BlogDesigner" && blog.designer?.toString() === user._id.toString() &&
        ["design_pending", "image_review_rejected"].includes(blog.status)) ||
      (user.role === "BlogImageReviewer" && blog.imageReviewer?.toString() === user._id.toString() &&
        blog.status === "image_review_pending") ||
      (user.role === "BlogFinalReviewer" && blog.finalReviewer?.toString() === user._id.toString() &&
        blog.status === "final_review_pending") ||
      (user.role === "BlogPublisher" && blog.publisher?.toString() === user._id.toString() &&
        blog.status === "ready_to_publish") ||
      (["BlogIdeaGiver", "BlogAssigner"].includes(user.role) && blog.status === "idea");

    if (!canEdit) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to edit this blog at its current stage"
      });
    }

    // Allowed updates include clusterSheet
    const allowedUpdates = [
      'title', 'excerpt', 'clusterSheet', 'content', 'cluster', 'tags', 'categories',
      'seoTitle', 'seoDescription', 'seoKeywords', 'expectedDeadline',
      'finalDeadline', 'isUrgent', 'featuredImage', 'images'
    ];

    const updateData = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    updateData.lastModifiedBy = user._id;

    // Save previous version if content changes
    if (req.body.title || req.body.clusterSheet || req.body.content || req.body.cluster) {
      blog.previousVersions.push({
        version: blog.version,
        title: blog.title,
        clusterSheet: blog.clusterSheet,
        content: blog.content,
        cluster: blog.cluster,
        modifiedAt: new Date(),
        modifiedBy: user._id,
        changeReason: req.body.changeReason || "Content update"
      });
      updateData.version = blog.version + 1;
    }

    const updatedBlog = await Blog.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('writer clusterReviewer reviewer1 reviewer2 designer imageReviewer finalReviewer publisher createdBy ideaGiver assigner', 'name email');

    res.status(200).json({
      success: true,
      message: "Blog updated successfully",
      data: updatedBlog
    });

  } catch (error) {
    console.error("Error updating blog:", error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Update blog status
// @route   PATCH /api/v1/blogs/:id/status
// @access  Private
export const updateBlogStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, comments } = req.body;
    const user = req.user;

    const blog = await Blog.findById(id);
    if (!blog || !blog.isActive) {
      return res.status(404).json({
        success: false,
        message: "Blog not found"
      });
    }

    // Validate status transition based on current status and user role
    const validTransitions = getValidStatusTransitions(blog.status, user.role, blog, user._id);

    if (!validTransitions.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${blog.status} to ${status} for your role`
      });
    }

    // Update status and add to workflow history
    await blog.updateStatus(status, user._id, comments);

    // Update relevant date fields for new workflow
    const now = new Date();
    const dateUpdates = {};

    switch (status) {
      case "assigned":
        dateUpdates.assignedAt = now;
        break;
      case "cluster_pending":
        dateUpdates.clusterStartedAt = now;
        break;
      case "cluster_review_pending":
        dateUpdates.clusterSubmittedAt = now;
        break;
      case "cluster_approved":
      case "cluster_rejected":
        dateUpdates.clusterReviewCompletedAt = now;
        break;
      case "content_pending":
        dateUpdates.contentStartedAt = now;
        break;
      case "review1_pending":
        dateUpdates.review1SubmittedAt = now;
        break;
      case "review1_approved":
      case "review1_rejected":
        dateUpdates.review1CompletedAt = now;
        break;
      case "review2_pending":
        dateUpdates.review2SubmittedAt = now;
        break;
      case "review2_approved":
      case "review2_rejected":
        dateUpdates.review2CompletedAt = now;
        break;
      case "design_pending":
        dateUpdates.designStartedAt = now;
        break;
      case "design_completed":
        dateUpdates.designCompletedAt = now;
        break;
      case "image_review_pending":
        dateUpdates.imageReviewSubmittedAt = now;
        break;
      case "image_review_approved":
      case "image_review_rejected":
        dateUpdates.imageReviewCompletedAt = now;
        break;
      case "final_review_pending":
        dateUpdates.finalReviewSubmittedAt = now;
        break;
      case "final_review_approved":
      case "final_review_rejected":
        dateUpdates.finalReviewCompletedAt = now;
        break;
      case "published":
        dateUpdates.publishedAt = now;
        dateUpdates.isPublished = true;
        break;
      case "archived":
        dateUpdates.archivedAt = now;
        dateUpdates.isPublished = false;
        break;
    }

    if (Object.keys(dateUpdates).length > 0) {
      await Blog.findByIdAndUpdate(id, dateUpdates);
    }

    // Get updated blog
    const updatedBlog = await Blog.findById(id)
      .populate('writer clusterReviewer reviewer1 reviewer2 designer imageReviewer finalReviewer publisher createdBy ideaGiver assigner', 'name email');

    res.status(200).json({
      success: true,
      message: "Blog status updated successfully",
      data: updatedBlog
    });

  } catch (error) {
    console.error("Error updating blog status:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Assign blog to team member (Updated for new roles)
// @route   PATCH /api/v1/blogs/:id/assign
// @access  Private (Admin, BlogAssigner)
export const assignBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const { assignments, deadline, comments } = req.body;

    // Check permissions
    if (!["Admin", "BlogAssigner"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only Admins and Blog Assigners can assign blogs"
      });
    }

    const blog = await Blog.findById(id);
    if (!blog || !blog.isActive) {
      return res.status(404).json({
        success: false,
        message: "Blog not found"
      });
    }

    // Validate assignments object structure
    if (!assignments || typeof assignments !== 'object') {
      return res.status(400).json({
        success: false,
        message: "Assignments object is required"
      });
    }

    const validRoles = ['writer', 'clusterReviewer', 'reviewer1', 'reviewer2', 'designer', 'imageReviewer', 'finalReviewer', 'publisher'];

    // Build update data
    const updateData = {
      assigner: req.user._id,
      lastModifiedBy: req.user._id
    };

    // Assign all provided roles
    validRoles.forEach(role => {
      if (assignments[role]) {
        updateData[role] = assignments[role];
      }
    });

    if (deadline) {
      updateData.expectedDeadline = deadline;
    }

    // Update status if assigning writer to idea
    if (assignments.writer && blog.status === 'idea') {
      updateData.status = 'assigned';
      updateData.assignedAt = new Date();
    }

    const updatedBlog = await Blog.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).populate('writer clusterReviewer reviewer1 reviewer2 designer imageReviewer finalReviewer publisher createdBy ideaGiver assigner', 'name email');

    // Add to workflow history
    const assignedRoles = Object.keys(assignments).filter(role => assignments[role]).join(', ');
    await updatedBlog.addWorkflowHistory(
      "assigned_to_writer",
      req.user._id,
      comments || `Assigned roles: ${assignedRoles}`
    );

    res.status(200).json({
      success: true,
      message: "Blog assigned successfully",
      data: updatedBlog
    });

  } catch (error) {
    console.error("Error assigning blog:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Delete blog (soft delete)
// @route   DELETE /api/v1/blogs/:id
// @access  Private (Admin only)
export const deleteBlog = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Only Admins can delete blogs"
      });
    }

    const blog = await Blog.findById(id);
    if (!blog) {
      return res.status(404).json({
        success: false,
        message: "Blog not found"
      });
    }

    // Soft delete
    const deletedBlog = await Blog.findByIdAndUpdate(
      id,
      {
        isActive: false,
        status: "archived",
        archivedAt: new Date(),
        lastModifiedBy: req.user._id
      },
      { new: true }
    );

    // Add to workflow history
    await deletedBlog.addWorkflowHistory("archived", req.user._id, "Blog archived by admin");

    res.status(200).json({
      success: true,
      message: "Blog archived successfully",
      data: deletedBlog
    });

  } catch (error) {
    console.error("Error deleting blog:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// Updated helper function for new workflow transitions
function getValidStatusTransitions(currentStatus, userRole, blog, userId) {
  const transitions = {
    "idea": {
      "Admin": ["assigned", "archived"],
      "BlogAssigner": ["assigned"],
      "BlogIdeaGiver": [] // Can edit but not change status directly
    },
    "assigned": {
      "Admin": ["cluster_pending", "idea", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["cluster_pending"] : []
    },
    "cluster_pending": {
      "Admin": ["cluster_review_pending", "assigned", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["cluster_review_pending"] : []
    },
    "cluster_review_pending": {
      "Admin": ["cluster_approved", "cluster_rejected", "cluster_pending", "archived"],
      "BlogClusterReviewer": blog.clusterReviewer?.toString() === userId.toString() ? ["cluster_approved", "cluster_rejected"] : []
    },
    "cluster_rejected": {
      "Admin": ["cluster_pending", "cluster_review_pending", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["cluster_pending"] : []
    },
    "cluster_approved": {
      "Admin": ["content_pending", "archived"],
      "BlogAssigner": ["content_pending"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["content_pending"] : []
    },
    "content_pending": {
      "Admin": ["review1_pending", "cluster_approved", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["review1_pending"] : []
    },
    "review1_pending": {
      "Admin": ["review1_approved", "review1_rejected", "content_pending", "archived"],
      "BlogReviewer1": blog.reviewer1?.toString() === userId.toString() ? ["review1_approved", "review1_rejected"] : []
    },
    "review1_rejected": {
      "Admin": ["content_pending", "review1_pending", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["content_pending"] : []
    },
    "review1_approved": {
      "Admin": ["review2_pending", "archived"],
      "BlogAssigner": ["review2_pending"]
    },
    "review2_pending": {
      "Admin": ["review2_approved", "review2_rejected", "review1_approved", "archived"],
      "BlogReviewer2": blog.reviewer2?.toString() === userId.toString() ? ["review2_approved", "review2_rejected"] : []
    },
    "review2_rejected": {
      "Admin": ["content_pending", "review2_pending", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["content_pending"] : []
    },
    "review2_approved": {
      "Admin": ["design_pending", "archived"],
      "BlogAssigner": ["design_pending"]
    },
    "design_pending": {
      "Admin": ["design_completed", "review2_approved", "archived"],
      "BlogDesigner": blog.designer?.toString() === userId.toString() ? ["design_completed"] : []
    },
    "design_completed": {
      "Admin": ["image_review_pending", "archived"],
      "BlogAssigner": ["image_review_pending"]
    },
    "image_review_pending": {
      "Admin": ["image_review_approved", "image_review_rejected", "design_completed", "archived"],
      "BlogImageReviewer": blog.imageReviewer?.toString() === userId.toString() ? ["image_review_approved", "image_review_rejected"] : []
    },
    "image_review_rejected": {
      "Admin": ["design_pending", "image_review_pending", "archived"],
      "BlogDesigner": blog.designer?.toString() === userId.toString() ? ["design_pending"] : []
    },
    "image_review_approved": {
      "Admin": ["final_review_pending", "archived"],
      "BlogAssigner": ["final_review_pending"]
    },
    "final_review_pending": {
      "Admin": ["final_review_approved", "final_review_rejected", "image_review_approved", "archived"],
      "BlogFinalReviewer": blog.finalReviewer?.toString() === userId.toString() ? ["final_review_approved", "final_review_rejected"] : []
    },
    "final_review_rejected": {
      "Admin": ["content_pending", "final_review_pending", "archived"],
      "BlogWriter": blog.writer?.toString() === userId.toString() ? ["content_pending"] : []
    },
    "final_review_approved": {
      "Admin": ["ready_to_publish", "archived"],
      "BlogAssigner": ["ready_to_publish"]
    },
    "ready_to_publish": {
      "Admin": ["published", "final_review_approved", "archived"],
      "BlogPublisher": blog.publisher?.toString() === userId.toString() ? ["published"] : []
    },
    "published": {
      "Admin": ["archived", "ready_to_publish"],
      "BlogPublisher": blog.publisher?.toString() === userId.toString() ? ["archived"] : []
    },
    "archived": {
      "Admin": ["idea", "published"]
    }
  };

  return transitions[currentStatus]?.[userRole] || [];
}

export const bulkAssignBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      assignments,
      deadline,
      comments,
      changeStatus = true
    } = req.body;
    // console.log("req.body",req.body)
    // console.log("I am cauzing the problem", assignments)
    // console.log("I am cauzing the problem", deadline)
    // console.log("I am cauzing the problem", comments)
    // console.log("I am cauzing the problem", changeStatus)

    // Check permissions
    if (!["Admin", "BlogAssigner"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only Admins and Blog Assigners can assign blogs"
      });
    }
    const blog = await Blog.findById(id);
    if (!blog || !blog.isActive) {
      console.log("I am here")
      return res.status(404).json({
        success: false,
        message: "Blog not found"
      });
    }

    // Validate that blog is in correct status for assignment
    if (blog.status !== 'idea' && blog.status !== 'assigned') {
      return res.status(400).json({
        success: false,
        message: "Blog must be in 'idea' or 'assigned' status to be assigned"
      });
    }

    // Validate assignments object
    // Validate assignments object with better error handling
    if (!assignments) {
      console.log("Assignments is missing or falsy:", assignments);
      return res.status(400).json({
        success: false,
        message: "Assignments object is required"
      });
    }

    if (typeof assignments !== 'object' || Array.isArray(assignments) || assignments === null) {
      console.log("Assignments is not a valid object:", typeof assignments, assignments);
      return res.status(400).json({
        success: false,
        message: "Assignments must be a valid object"
      });
    }

    // Check if assignments object is empty
    if (Object.keys(assignments).length === 0) {
      console.log("Assignments object is empty");
      return res.status(400).json({
        success: false,
        message: "Assignments object cannot be empty"
      });
    }

    // Validate that assignments contains at least some valid role keys
    const validRoles = ['writer', 'clusterReviewer', 'reviewer1', 'reviewer2', 'designer', 'imageReviewer', 'finalReviewer', 'publisher'];
    const providedRoles = Object.keys(assignments).filter(key => validRoles.includes(key));

    if (providedRoles.length === 0) {
      console.log("No valid role assignments found:", Object.keys(assignments));
      return res.status(400).json({
        success: false,
        message: "At least one valid role assignment is required"
      });
    }

    console.log("Valid assignments received:", assignments);

    // Validate required assignments
    const requiredRoles = ['writer', 'clusterReviewer', 'reviewer1', 'reviewer2', 'designer', 'imageReviewer', 'finalReviewer', 'publisher'];
    const missingRoles = requiredRoles.filter(role => !assignments[role]);
    
    if (missingRoles.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required role assignments: ${missingRoles.join(', ')}`
      });
    }

    // Validate that all assigned users exist and have correct roles
    const assignedUserIds = Object.values(assignments);
    const assignedUsers = await User.find({
      _id: { $in: assignedUserIds },
      isActive: true
    });

    if (assignedUsers.length !== assignedUserIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more assigned users not found or inactive"
      });
    }

    // Validate user roles
    const roleValidation = {
      writer: ['BlogWriter'],
      clusterReviewer: ['BlogClusterReviewer'],
      reviewer1: ['BlogReviewer1'],
      reviewer2: ['BlogReviewer2'],
      designer: ['BlogDesigner'],
      imageReviewer: ['BlogImageReviewer'],
      finalReviewer: ['BlogFinalReviewer'],
      publisher: ['BlogPublisher']
    };

    for (const [roleKey, userId] of Object.entries(assignments)) {
      const assignedUser = assignedUsers.find(u => u._id.toString() === userId.toString());
      const allowedRoles = roleValidation[roleKey];

      if (assignedUser && !allowedRoles.includes(assignedUser.role)) {
        return res.status(400).json({
          success: false,
          message: `User ${assignedUser.name} (${assignedUser.role}) cannot be assigned as ${roleKey}`
        });
      }
    }

    // Build update object
    const updateData = {
      ...assignments,
      assigner: req.user._id,
      lastModifiedBy: req.user._id
    };

    if (deadline) {
      updateData.expectedDeadline = new Date(deadline);
    }

    // Update status if requested and currently 'idea'
    if (changeStatus && blog.status === 'idea') {
      updateData.status = 'assigned';
      updateData.assignedAt = new Date();
    }

    // Update the blog
    const updatedBlog = await Blog.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate([
      'writer',
      'clusterReviewer',
      'reviewer1',
      'reviewer2',
      'designer',
      'imageReviewer',
      'finalReviewer',
      'publisher',
      'createdBy',
      'ideaGiver',
      'assigner'
    ].join(' '), 'name email role');

    // Add to workflow history
    const assignedRoles = Object.keys(assignments);
    await updatedBlog.addWorkflowHistory(
      "assigned_to_writer",
      req.user._id,
      comments || `Bulk assigned roles: ${assignedRoles.join(', ')}`
    );

    res.status(200).json({
      success: true,
      message: "Blog assigned successfully to all team members",
      data: updatedBlog
    });

  } catch (error) {
    console.error("Error bulk assigning blog:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Get blogs available for assignment
// @route   GET /api/v1/blogs/assignable
// @access  Private (Admin, BlogAssigner)
export const getAssignableBlogs = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;

    // Check permissions
    if (!["Admin", "BlogAssigner"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only Admins and Blog Assigners can view assignable blogs"
      });
    }

    // Build query - blogs that are ideas or partially assigned
    let query = {
      isActive: true,
      status: { $in: ['idea', 'assigned'] }
    };

    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { excerpt: { $regex: search, $options: 'i' } },
        { 'cluster.name': { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Fetch blogs
    const blogs = await Blog.find(query)
      .populate([
        'writer',
        'clusterReviewer',
        'reviewer1',
        'reviewer2',
        'designer',
        'imageReviewer',
        'finalReviewer',
        'publisher',
        'createdBy',
        'ideaGiver'
      ].join(' '), 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Get total count
    const totalBlogs = await Blog.countDocuments(query);

    // Add assignment completion status to each blog
    const blogsWithStatus = blogs.map(blog => {
      const requiredRoles = ['writer', 'clusterReviewer', 'reviewer1', 'reviewer2', 'designer', 'imageReviewer', 'finalReviewer', 'publisher'];
      const assignedRoles = requiredRoles.filter(role => blog[role]);

      return {
        ...blog.toJSON(),
        assignmentStatus: {
          completed: assignedRoles.length === requiredRoles.length,
          assignedRoles: assignedRoles.length,
          totalRoles: requiredRoles.length,
          missingRoles: requiredRoles.filter(role => !blog[role])
        }
      };
    });

    res.status(200).json({
      success: true,
      message: "Assignable blogs retrieved successfully",
      data: {
        blogs: blogsWithStatus,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalBlogs / parseInt(limit)),
          totalBlogs,
          hasNextPage: parseInt(page) < Math.ceil(totalBlogs / parseInt(limit)),
          hasPrevPage: parseInt(page) > 1
        }
      }
    });

  } catch (error) {
    console.error("Error getting assignable blogs:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// @desc    Get assignment overview/dashboard
// @route   GET /api/v1/assignment/overview
// @access  Private (Admin, BlogAssigner)
export const getAssignmentOverview = async (req, res) => {
  try {
    // Check permissions
    if (!["Admin", "BlogAssigner"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only Admins and Blog Assigners can view assignment overview"
      });
    }

    // Get blog counts by status
    const blogStats = await Blog.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Get unassigned blogs count
    const unassignedBlogs = await Blog.countDocuments({
      isActive: true,
      status: 'idea'
    });

    // Get partially assigned blogs
    const partiallyAssigned = await Blog.countDocuments({
      isActive: true,
      status: 'assigned',
      $or: [
        { writer: { $exists: false } },
        { clusterReviewer: { $exists: false } },
        { reviewer1: { $exists: false } },
        { reviewer2: { $exists: false } },
        { designer: { $exists: false } },
        { imageReviewer: { $exists: false } },
        { finalReviewer: { $exists: false } },
        { publisher: { $exists: false } }
      ]
    });

    // Get overdue blogs
    const overdueBlogsCount = await Blog.countDocuments({
      isActive: true,
      expectedDeadline: { $lt: new Date() },
      status: { $nin: ['published', 'archived'] }
    });

    // Get urgent blogs
    const urgentBlogsCount = await Blog.countDocuments({
      isActive: true,
      isUrgent: true,
      status: { $nin: ['published', 'archived'] }
    });

    // Get team workload (blogs assigned to each person)
    const teamWorkload = await Blog.aggregate([
      { $match: { isActive: true, status: { $nin: ['published', 'archived'] } } },
      {
        $facet: {
          writers: [
            { $group: { _id: '$writer', count: { $sum: 1 } } },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
            { $unwind: '$user' },
            { $project: { name: '$user.name', email: '$user.email', count: 1 } }
          ],
          reviewers1: [
            { $group: { _id: '$reviewer1', count: { $sum: 1 } } },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
            { $unwind: '$user' },
            { $project: { name: '$user.name', email: '$user.email', count: 1 } }
          ],
          designers: [
            { $group: { _id: '$designer', count: { $sum: 1 } } },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
            { $unwind: '$user' },
            { $project: { name: '$user.name', email: '$user.email', count: 1 } }
          ]
        }
      }
    ]);

    res.status(200).json({
      success: true,
      message: "Assignment overview retrieved successfully",
      data: {
        blogStats: blogStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        unassignedBlogs,
        partiallyAssigned,
        overdueBlogsCount,
        urgentBlogsCount,
        teamWorkload: teamWorkload[0]
      }
    });

  } catch (error) {
    console.error("Error getting assignment overview:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};