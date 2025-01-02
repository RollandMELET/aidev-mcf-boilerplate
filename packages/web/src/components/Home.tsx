import React, { useState, useEffect } from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  AppBar,
  Toolbar,
  Paper,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, ExitToApp as LogoutIcon } from '@mui/icons-material';
import { auth, db } from '../config/firebase';
import { signOut } from 'firebase/auth';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

interface Question {
  id: string;
  text: string;
  type: string;
}

export const Home = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [open, setOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState('text');
  const navigate = useNavigate();

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'questions'));
      const questionsList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Question));
      setQuestions(questionsList);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const handleOpen = (question?: Question) => {
    if (question) {
      setEditingQuestion(question);
      setQuestionText(question.text);
      setQuestionType(question.type);
    } else {
      setEditingQuestion(null);
      setQuestionText('');
      setQuestionType('text');
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setEditingQuestion(null);
    setQuestionText('');
    setQuestionType('text');
  };

  const handleSave = async () => {
    try {
      if (editingQuestion) {
        await updateDoc(doc(db, 'questions', editingQuestion.id), {
          text: questionText,
          type: questionType,
        });
      } else {
        await addDoc(collection(db, 'questions'), {
          text: questionText,
          type: questionType,
        });
      }
      fetchQuestions();
      handleClose();
    } catch (error) {
      console.error('Error saving question:', error);
    }
  };

  const handleDelete = async (questionId: string) => {
    try {
      await deleteDoc(doc(db, 'questions', questionId));
      fetchQuestions();
    } catch (error) {
      console.error('Error deleting question:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            🛷 Sales Sleigh Admin
          </Typography>
          <IconButton color="inherit" onClick={handleLogout}>
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h5">
            Discovery Call Questions
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpen()}
          >
            Add Question
          </Button>
        </Box>

        <Paper elevation={2}>
          <List>
            {questions.map((question, index) => (
              <ListItem
                key={question.id}
                secondaryAction={
                  <Box>
                    <IconButton edge="end" onClick={() => handleOpen(question)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton edge="end" onClick={() => handleDelete(question.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                }
              >
                <ListItemText
                  primary={`${index + 1}. ${question.text}`}
                  secondary={`Type: ${question.type}`}
                />
              </ListItem>
            ))}
          </List>
        </Paper>

        <Dialog open={open} onClose={handleClose}>
          <DialogTitle>
            {editingQuestion ? 'Edit Question' : 'Add New Question'}
          </DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Question"
              type="text"
              fullWidth
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
            />
            <TextField
              select
              margin="dense"
              label="Question Type"
              fullWidth
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value)}
              SelectProps={{
                native: true,
              }}
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="boolean">Yes/No</option>
            </TextField>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button onClick={handleSave} variant="contained">
              Save
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};
