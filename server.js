const express = require('express');
const Joi = require('joi');
const app = express();

app.use(express.json());

// In-memory database (replace with actual database in production)
let profiles = [];
let currentId = 1;

// Joi validation schemas
const profileSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^[0-9]{10,15}$/).optional(),
  age: Joi.number().integer().min(13).max(120).required(),
  bio: Joi.string().max(500).optional(),
  skills: Joi.array().items(Joi.string()).optional(),
  website: Joi.string().uri().optional(),
  location: Joi.object({
    city: Joi.string().required(),
    country: Joi.string().required()
  }).optional()
});

const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).optional(),
  lastName: Joi.string().min(2).max(50).optional(),
  email: Joi.string().email().optional(),
  phone: Joi.string().pattern(/^[0-9]{10,15}$/).optional(),
  age: Joi.number().integer().min(13).max(120).optional(),
  bio: Joi.string().max(500).optional(),
  skills: Joi.array().items(Joi.string()).optional(),
  website: Joi.string().uri().optional(),
  location: Joi.object({
    city: Joi.string().required(),
    country: Joi.string().required()
  }).optional()
}).min(1); // At least one field must be present

// Middleware for validation
const validateProfile = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        details: error.details.map(d => d.message)
      });
    }
    next();
  };
};

// GET all profiles
app.get('/api/profiles', (req, res) => {
  res.json({
    success: true,
    count: profiles.length,
    data: profiles
  });
});

// GET single profile by ID
app.get('/api/profiles/:id', (req, res) => {
  const profile = profiles.find(p => p.id === parseInt(req.params.id));
  
  if (!profile) {
    return res.status(404).json({
      success: false,
      message: 'Profile not found'
    });
  }
  
  res.json({
    success: true,
    data: profile
  });
});

// POST create new profile
app.post('/api/profiles', validateProfile(profileSchema), (req, res) => {
  // Check if email already exists
  const existingProfile = profiles.find(p => p.email === req.body.email);
  if (existingProfile) {
    return res.status(409).json({
      success: false,
      message: 'Email already exists'
    });
  }

  const newProfile = {
    id: currentId++,
    ...req.body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  profiles.push(newProfile);
  
  res.status(201).json({
    success: true,
    message: 'Profile created successfully',
    data: newProfile
  });
});

// PUT update entire profile
app.put('/api/profiles/:id', validateProfile(profileSchema), (req, res) => {
  const index = profiles.findIndex(p => p.id === parseInt(req.params.id));
  
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Profile not found'
    });
  }
  
  // Check if email conflicts with another profile
  const emailConflict = profiles.find(
    p => p.email === req.body.email && p.id !== parseInt(req.params.id)
  );
  
  if (emailConflict) {
    return res.status(409).json({
      success: false,
      message: 'Email already exists'
    });
  }
  
  profiles[index] = {
    id: profiles[index].id,
    ...req.body,
    createdAt: profiles[index].createdAt,
    updatedAt: new Date().toISOString()
  };
  
  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: profiles[index]
  });
});

// PATCH partial update profile
app.patch('/api/profiles/:id', validateProfile(updateProfileSchema), (req, res) => {
  const index = profiles.findIndex(p => p.id === parseInt(req.params.id));
  
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Profile not found'
    });
  }
  
  // Check if email conflicts with another profile
  if (req.body.email) {
    const emailConflict = profiles.find(
      p => p.email === req.body.email && p.id !== parseInt(req.params.id)
    );
    
    if (emailConflict) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists'
      });
    }
  }
  
  profiles[index] = {
    ...profiles[index],
    ...req.body,
    updatedAt: new Date().toISOString()
  };
  
  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: profiles[index]
  });
});

// DELETE profile
app.delete('/api/profiles/:id', (req, res) => {
  const index = profiles.findIndex(p => p.id === parseInt(req.params.id));
  
  if (index === -1) {
    return res.status(404).json({
      success: false,
      message: 'Profile not found'
    });
  }
  
  const deletedProfile = profiles.splice(index, 1)[0];
  
  res.json({
    success: true,
    message: 'Profile deleted successfully',
    data: deletedProfile
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: err.message
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});