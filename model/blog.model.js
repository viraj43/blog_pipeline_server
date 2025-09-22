import mongoose from "mongoose";

// Comment schema for blog comments
const commentSchema = new mongoose.Schema(
  {
    author: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User", 
      required: true 
    },
    content: { 
      type: String, 
      required: true, 
      trim: true,
      maxlength: 1000 
    },
    isApproved: { 
      type: Boolean, 
      default: false 
    },
    approvedBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User" 
    },
    approvedAt: { 
      type: Date 
    }
  },
  { timestamps: true }
);

// Blog workflow history schema
const workflowHistorySchema = new mongoose.Schema(
  {
    stage: {
      type: String,
      enum: [
        "idea_created",
        "assigned_to_writer",
        "cluster_creation_started",
        "cluster_submitted_for_review",
        "cluster_approved",
        "cluster_rejected",
        "content_creation_started",
        "content_submitted_for_review1",
        "review1_approved",
        "review1_rejected",
        "content_submitted_for_review2",
        "review2_approved", 
        "review2_rejected",
        "sent_to_designer",
        "design_completed",
        "images_submitted_for_review",
        "images_approved",
        "images_rejected",
        "submitted_for_final_review",
        "final_review_approved",
        "final_review_rejected",
        "ready_to_publish",
        "published",
        "archived"
      ],
      required: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    comments: {
      type: String,
      trim: true,
      maxlength: 500
    },
    attachments: [{
      fileName: String,
      fileUrl: String,
      fileType: String,
      fileSize: Number
    }]
  },
  { timestamps: true }
);

// Main blog schema
const blogSchema = new mongoose.Schema(
  {
    // Basic blog information
    title: { 
      type: String, 
      required: true, 
      trim: true,
      maxlength: 200
    },
    slug: { 
      type: String, 
      unique: true, 
      lowercase: true,
      trim: true
    },
    excerpt: { 
      type: String, 
      trim: true,
      maxlength: 300
    },
    
    // Separate cluster and content fields
    clusterSheet: { 
      type: String, 
      trim: true,
      validate: {
        validator: function(v) {
          // Check if it's a valid Google Sheets URL or empty
          if (!v) return true;
          const sheetsUrlPattern = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9-_]+/;
          return sheetsUrlPattern.test(v);
        },
        message: 'Cluster sheet must be a valid Google Sheets link'
      }
    },
    content: { 
      type: String, 
      trim: true,
      validate: {
        validator: function(v) {
          // Check if it's a valid Google Docs URL or empty
          if (!v) return true;
          const docsUrlPattern = /^https:\/\/docs\.google\.com\/document\/d\/[a-zA-Z0-9-_]+/;
          return docsUrlPattern.test(v);
        },
        message: 'Content must be a valid Google Docs link'
      }
    },
    
    // Cluster information (keeping for backward compatibility and additional metadata)
    cluster: {
      name: {
        type: String,
        trim: true,
        maxlength: 100
      },
      description: {
        type: String,
        trim: true,
        maxlength: 300
      }
    },

    // Blog metadata
    tags: [{
      type: String,
      trim: true,
      lowercase: true
    }],
    categories: [{
      type: String,
      trim: true
    }],
    featuredImage: {
      url: String,
      alt: String,
      caption: String
    },
    images: [{
      url: String,
      alt: String,
      caption: String,
      position: Number // For ordering images in content
    }],

    // SEO fields
    seoTitle: {
      type: String,
      trim: true,
      maxlength: 60
    },
    seoDescription: {
      type: String,
      trim: true,
      maxlength: 160
    },
    seoKeywords: [{
      type: String,
      trim: true,
      lowercase: true
    }],

    // Updated workflow status
    status: {
      type: String,
      enum: [
        "idea", // Blog idea created
        "assigned", // Assigned to writer by assigner
        "cluster_pending", // Writer working on cluster sheet
        "cluster_review_pending", // Cluster submitted for review
        "cluster_approved", // Cluster approved, ready for content
        "cluster_rejected", // Cluster needs changes
        "content_pending", // Writer working on content
        "review1_pending", // Content submitted to reviewer 1
        "review1_approved", // Approved by reviewer 1
        "review1_rejected", // Rejected by reviewer 1
        "review2_pending", // Submitted to reviewer 2
        "review2_approved", // Approved by reviewer 2
        "review2_rejected", // Rejected by reviewer 2
        "design_pending", // Sent to designer for images
        "design_completed", // Design work completed
        "image_review_pending", // Images pending review
        "image_review_approved", // Images approved
        "image_review_rejected", // Images rejected
        "final_review_pending", // Final review stage
        "final_review_approved", // Final review approved
        "final_review_rejected", // Final review rejected
        "ready_to_publish", // Ready for publication
        "published", // Published live
        "archived" // Archived
      ],
      default: "idea",
      index: true
    },

    // Extended team assignments
    ideaGiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    assigner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    writer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    clusterReviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    reviewer1: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    reviewer2: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    designer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    imageReviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    finalReviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    publisher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    // Extended date tracking
    assignedAt: { type: Date },
    clusterStartedAt: { type: Date },
    clusterSubmittedAt: { type: Date },
    clusterReviewCompletedAt: { type: Date },
    contentStartedAt: { type: Date },
    contentSubmittedAt: { type: Date },
    review1SubmittedAt: { type: Date },
    review1CompletedAt: { type: Date },
    review2SubmittedAt: { type: Date },
    review2CompletedAt: { type: Date },
    designStartedAt: { type: Date },
    designCompletedAt: { type: Date },
    imageReviewSubmittedAt: { type: Date },
    imageReviewCompletedAt: { type: Date },
    finalReviewSubmittedAt: { type: Date },
    finalReviewCompletedAt: { type: Date },
    publishedAt: { type: Date },
    archivedAt: { type: Date },

    // Deadline management
    expectedDeadline: { type: Date },
    finalDeadline: { type: Date },
    isUrgent: { type: Boolean, default: false },

    // Blog settings
    isPublished: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    allowComments: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },

    // Analytics and engagement
    viewCount: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    
    // Comments
    comments: [commentSchema],
    commentsCount: { type: Number, default: 0 },

    // Workflow history
    workflowHistory: [workflowHistorySchema],

    // Extended review feedback
    clusterReviewFeedback: {
      approved: Boolean,
      comments: String,
      reviewedAt: Date,
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    },
    review1Feedback: {
      approved: Boolean,
      comments: String,
      reviewedAt: Date,
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    },
    review2Feedback: {
      approved: Boolean,
      comments: String,
      reviewedAt: Date,
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    },
    imageReviewFeedback: {
      approved: Boolean,
      comments: String,
      reviewedAt: Date,
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    },
    finalReviewFeedback: {
      approved: Boolean,
      comments: String,
      reviewedAt: Date,
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    },

    // Version control for content and links
    version: { type: Number, default: 1 },
    previousVersions: [{
      version: Number,
      title: String,
      clusterSheet: String, // Google Sheets link
      content: String, // Google Docs link
      cluster: {
        name: String,
        description: String
      },
      modifiedAt: Date,
      modifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      },
      changeReason: String
    }],

    // Creator and updater tracking
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { 
    timestamps: true,
    // Updated indexes for better performance
    indexes: [
      { status: 1 },
      { isPublished: 1, isActive: 1 },
      { tags: 1 },
      { categories: 1 },
      { publishedAt: -1 },
      { writer: 1, status: 1 },
      { clusterReviewer: 1, status: 1 },
      { reviewer1: 1, status: 1 },
      { reviewer2: 1, status: 1 },
      { designer: 1, status: 1 },
      { imageReviewer: 1, status: 1 },
      { finalReviewer: 1, status: 1 },
      { publisher: 1, status: 1 }
    ]
  }
);

// Generate slug from title before saving
blogSchema.pre("save", function (next) {
  if (this.isModified("title") && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
    
    // Add timestamp to ensure uniqueness
    if (!this.isNew) {
      this.slug += `-${Date.now()}`;
    }
  }
  next();
});

// Update comments count when comments are modified
blogSchema.pre("save", function (next) {
  if (this.isModified("comments")) {
    this.commentsCount = this.comments.filter(comment => comment.isApproved).length;
  }
  next();
});

// Instance method to add workflow history
blogSchema.methods.addWorkflowHistory = function(stage, performedBy, comments = "", attachments = []) {
  this.workflowHistory.push({
    stage,
    performedBy,
    comments,
    attachments
  });
  return this.save();
};

// Updated instance method to update status and add history
blogSchema.methods.updateStatus = function(newStatus, performedBy, comments = "") {
  this.status = newStatus;
  this.lastModifiedBy = performedBy;
  
  // Updated status to stage mapping
  const statusToStage = {
    "assigned": "assigned_to_writer",
    "cluster_pending": "cluster_creation_started",
    "cluster_review_pending": "cluster_submitted_for_review",
    "cluster_approved": "cluster_approved",
    "cluster_rejected": "cluster_rejected",
    "content_pending": "content_creation_started",
    "review1_pending": "content_submitted_for_review1",
    "review1_approved": "review1_approved",
    "review1_rejected": "review1_rejected",
    "review2_pending": "content_submitted_for_review2",
    "review2_approved": "review2_approved",
    "review2_rejected": "review2_rejected",
    "design_pending": "sent_to_designer",
    "design_completed": "design_completed",
    "image_review_pending": "images_submitted_for_review",
    "image_review_approved": "images_approved",
    "image_review_rejected": "images_rejected",
    "final_review_pending": "submitted_for_final_review",
    "final_review_approved": "final_review_approved",
    "final_review_rejected": "final_review_rejected",
    "ready_to_publish": "ready_to_publish",
    "published": "published",
    "archived": "archived"
  };

  const stage = statusToStage[newStatus] || newStatus;
  return this.addWorkflowHistory(stage, performedBy, comments);
};

// Static method to get blogs by status
blogSchema.statics.getByStatus = function(status, populateFields = "") {
  return this.find({ status, isActive: true }).populate(populateFields);
};

// Updated static method to get user's assigned blogs
blogSchema.statics.getUserBlogs = function(userId, role) {
  const roleToField = {
    "BlogWriter": "writer",
    "BlogClusterReviewer": "clusterReviewer",
    "BlogReviewer1": "reviewer1", 
    "BlogReviewer2": "reviewer2",
    "BlogDesigner": "designer",
    "BlogImageReviewer": "imageReviewer",
    "BlogFinalReviewer": "finalReviewer",
    "BlogPublisher": "publisher",
    "BlogAssigner": "assigner",
    "BlogIdeaGiver": "ideaGiver"
  };

  const field = roleToField[role];
  if (!field) return this.find({});

  const query = { isActive: true };
  query[field] = userId;

  return this.find(query).populate('writer clusterReviewer reviewer1 reviewer2 designer imageReviewer finalReviewer publisher');
};

// Method to get current assignee based on status
blogSchema.methods.getCurrentAssignee = function() {
  const statusAssigneeMap = {
    "idea": null,
    "assigned": this.writer,
    "cluster_pending": this.writer,
    "cluster_review_pending": this.clusterReviewer,
    "cluster_approved": this.writer,
    "cluster_rejected": this.writer,
    "content_pending": this.writer,
    "review1_pending": this.reviewer1,
    "review1_approved": this.assigner, // Assigner decides next step
    "review1_rejected": this.writer,
    "review2_pending": this.reviewer2,
    "review2_approved": this.assigner, // Assigner decides next step
    "review2_rejected": this.writer,
    "design_pending": this.designer,
    "design_completed": this.assigner, // Assigner decides next step
    "image_review_pending": this.imageReviewer,
    "image_review_approved": this.assigner, // Assigner decides next step
    "image_review_rejected": this.designer,
    "final_review_pending": this.finalReviewer,
    "final_review_approved": this.assigner, // Assigner decides next step
    "final_review_rejected": this.writer,
    "ready_to_publish": this.publisher,
    "published": null,
    "archived": null
  };

  return statusAssigneeMap[this.status] || null;
};

// Method to check if all required assignees are set
blogSchema.methods.hasAllRequiredAssignees = function() {
  const requiredFields = ['writer', 'clusterReviewer', 'reviewer1', 'reviewer2', 'designer', 'imageReviewer', 'finalReviewer', 'publisher'];
  return requiredFields.every(field => this[field]);
};

const Blog = mongoose.model("Blog", blogSchema);
export default Blog;