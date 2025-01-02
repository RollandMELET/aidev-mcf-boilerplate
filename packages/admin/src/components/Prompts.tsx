import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import CloseIcon from '@mui/icons-material/Close';
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

interface Prompt {
  id: string;
  name: string;
  content: string;
  description: string;
  isActive: boolean;
}

export const Prompts = () => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    content: '',
    description: '',
    isActive: false,
  });

  useEffect(() => {
    fetchPrompts();
  }, []);

  const fetchPrompts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'prompts'));
      const promptsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Prompt[];
      setPrompts(promptsData);
    } catch (error) {
      console.error('Error fetching prompts:', error);
    }
  };

  const handleOpen = (prompt?: Prompt) => {
    if (prompt) {
      setSelectedPrompt(prompt);
      setFormData({
        name: prompt.name,
        content: prompt.content,
        description: prompt.description,
        isActive: prompt.isActive,
      });
    } else {
      setSelectedPrompt(null);
      setFormData({
        name: '',
        content: '',
        description: '',
        isActive: false,
      });
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setSelectedPrompt(null);
    setFormData({
      name: '',
      content: '',
      description: '',
      isActive: false,
    });
  };

  const handleSave = async () => {
    try {
      if (selectedPrompt) {
        await updateDoc(doc(db, 'prompts', selectedPrompt.id), formData);
      } else {
        await addDoc(collection(db, 'prompts'), formData);
      }
      handleClose();
      fetchPrompts();
    } catch (error) {
      console.error('Error saving prompt:', error);
    }
  };

  const handleDelete = async (promptId: string) => {
    try {
      await deleteDoc(doc(db, 'prompts', promptId));
      fetchPrompts();
    } catch (error) {
      console.error('Error deleting prompt:', error);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Prompts Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
        >
          Add Prompt
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {prompts.map((prompt) => (
              <TableRow key={prompt.id}>
                <TableCell>{prompt.name}</TableCell>
                <TableCell>{prompt.description}</TableCell>
                <TableCell>{prompt.isActive ? 'Active' : 'Inactive'}</TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => handleOpen(prompt)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton onClick={() => handleDelete(prompt.id)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog 
        open={open} 
        onClose={handleClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            minHeight: '80vh'
          }
        }}
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">
              {selectedPrompt ? 'Edit Prompt' : 'Add Prompt'}
            </Typography>
            <IconButton onClick={handleClose} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  autoFocus
                  label="Name"
                  fullWidth
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  variant="outlined"
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  label="Status"
                  fullWidth
                  value={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'true' })}
                  variant="outlined"
                  SelectProps={{
                    native: true,
                  }}
                >
                  <option value="false">Inactive</option>
                  <option value="true">Active</option>
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Description"
                  fullWidth
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  variant="outlined"
                  multiline
                  rows={2}
                />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                  Prompt Content
                </Typography>
                <Typography variant="caption" color="textSecondary" display="block" gutterBottom>
                  {"Use {{qa}} as a placeholder where you want the questions and answers to be inserted"}
                </Typography>
                <TextField
                  fullWidth
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  variant="outlined"
                  multiline
                  rows={20}
                  sx={{
                    '& .MuiInputBase-root': {
                      fontFamily: 'monospace',
                      fontSize: '0.9rem',
                    }
                  }}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={handleClose}>Cancel</Button>
          <Button 
            onClick={handleSave} 
            variant="contained"
            disabled={!formData.name || !formData.content}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
