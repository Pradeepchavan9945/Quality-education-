const fs = require('fs');
const Resource = require('../models/Resource');
const Version = require('../models/Version');

// @desc    Upload a new educational resource (Student only)
// @route   POST /api/resources/upload
const uploadResource = async (req, res) => {
  try {
    const { title, subject, description, keywords } = req.body;

    // 1. Validate required fields (title and subject)
    if (!title || !subject) {
      // Remove uploaded file if validation fails
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: 'Please provide both title and subject',
      });
    }

    // 2. Parse keywords (accept comma-separated string or array)
    let parsedKeywords = [];
    if (typeof keywords === 'string' && keywords.trim() !== '') {
      parsedKeywords = keywords.split(',').map((kw) => kw.trim()).filter(Boolean);
    } else if (Array.isArray(keywords)) {
      parsedKeywords = keywords;
    }

    // 3. Save resource in MongoDB
    const resource = await Resource.create({
      title,
      subject,
      description: description || '',
      keywords: parsedKeywords,
      filePath: `uploads/${req.file.filename}`,
      originalFileName: req.file.originalname,
      uploadedBy: req.user._id,
      status: 'pending',
      currentVersion: 1,
    });

    // 4. Create initial Version 1 record (rollback resource if this fails)
    try {
      await Version.create({
        resourceId: resource._id,
        versionNumber: 1,
        filePath: resource.filePath,
        originalFileName: resource.originalFileName,
        uploadedBy: req.user._id,
      });
    } catch (versionError) {
      await Resource.findByIdAndDelete(resource._id);
      throw versionError;
    }

    // 5. Return created resource
    return res.status(201).json({
      success: true,
      message: 'Resource uploaded successfully',
      resource,
    });
  } catch (error) {
    // Remove uploaded file if database save fails
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(500).json({
      success: false,
      message: 'Server error while uploading resource',
    });
  }
};

// @desc    Upload a new version of an existing resource (Owner student only, when changes_requested)
// @route   POST /api/resources/:id/versions
const uploadNewVersion = async (req, res) => {
  const removeUploadedFile = () => {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  };

  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      removeUploadedFile();
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    // Only the original student who uploaded the resource can upload a new version
    if (resource.uploadedBy.toString() !== req.user._id.toString()) {
      removeUploadedFile();
      return res.status(403).json({
        success: false,
        message: 'Only the resource owner can upload a new version',
      });
    }

    // Only allow new version when status is changes_requested
    if (resource.status !== 'changes_requested') {
      removeUploadedFile();
      return res.status(400).json({
        success: false,
        message: 'A new version can only be uploaded when changes are requested',
      });
    }

    const nextVersion = resource.currentVersion + 1;
    const newFilePath = `uploads/${req.file.filename}`;

    // Create new Version document
    const version = await Version.create({
      resourceId: resource._id,
      versionNumber: nextVersion,
      filePath: newFilePath,
      originalFileName: req.file.originalname,
      uploadedBy: req.user._id,
    });

    // Update Resource with latest version and reset status to pending
    resource.currentVersion = nextVersion;
    resource.filePath = newFilePath;
    resource.originalFileName = req.file.originalname;
    resource.status = 'pending';
    await resource.save();

    return res.status(201).json({
      success: true,
      message: `Version ${nextVersion} uploaded successfully`,
      resource,
      version,
    });
  } catch (error) {
    removeUploadedFile();
    return res.status(500).json({
      success: false,
      message: 'Server error while uploading new version',
    });
  }
};

// @desc    Get version history of a resource (Owner, Faculty, or Admin)
// @route   GET /api/resources/:id/versions
const getVersionHistory = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    const isOwner = resource.uploadedBy.toString() === req.user._id.toString();
    const isFacultyOrAdmin = req.user.role === 'faculty' || req.user.role === 'admin';

    if (!isOwner && !isFacultyOrAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: you cannot view this version history',
      });
    }

    const versions = await Version.find({ resourceId: resource._id })
      .populate('uploadedBy', 'name email role')
      .sort({ versionNumber: -1 });

    return res.status(200).json({
      success: true,
      count: versions.length,
      versions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching version history',
    });
  }
};

// @desc    Get all resources with optional status & search filters (Faculty / Admin)
// @route   GET /api/resources
const getAllResources = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { subject: regex }, { keywords: regex }];
    }

    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: resources.length,
      resources,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching resources',
    });
  }
};

// @desc    Get logged-in student's own uploaded resources
// @route   GET /api/resources/my
const getMyResources = async (req, res) => {
  try {
    const resources = await Resource.find({ uploadedBy: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: resources.length,
      resources,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching your resources',
    });
  }
};

// @desc    Get published resources (approved & isPublished=true) with search
// @route   GET /api/resources/published
const getPublishedResources = async (req, res) => {
  try {
    const { search } = req.query;
    const query = { status: 'approved', isPublished: true };

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { subject: regex }, { keywords: regex }];
    }

    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name')
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: resources.length,
      resources,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while fetching published resources',
    });
  }
};

// @desc    Publish or unpublish an approved resource (Faculty / Admin)
// @route   PATCH /api/resources/:id/publish
const togglePublishResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
      });
    }

    if (resource.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved resources can be published',
      });
    }

    resource.isPublished = !resource.isPublished;
    await resource.save();

    return res.status(200).json({
      success: true,
      message: resource.isPublished ? 'Resource published successfully' : 'Resource unpublished successfully',
      resource,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error while updating publish status',
    });
  }
};

module.exports = {
  uploadResource,
  uploadNewVersion,
  getVersionHistory,
  getAllResources,
  getMyResources,
  getPublishedResources,
  togglePublishResource,
};
