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
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  KeyboardArrowUp as UpIcon,
  KeyboardArrowDown as DownIcon,
} from '@mui/icons-material';
import { collection, getDocs, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

interface Question {
  id: string;
  text: string;
  type: string;
  order: number;
}

export const Home = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [open, setOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [formData, setFormData] = useState({ text: '', type: 'text' });

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'questions'));
      const questionsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Question[];
      
      // Sort questions by order
      questionsData.sort((a, b) => (a.order || 0) - (b.order || 0));
      setQuestions(questionsData);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const handleOpen = (question?: Question) => {
    if (question) {
      setSelectedQuestion(question);
      setFormData({ text: question.text, type: question.type });
    } else {
      setSelectedQuestion(null);
      setFormData({ text: '', type: 'text' });
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setSelectedQuestion(null);
    setFormData({ text: '', type: 'text' });
  };

  const handleSave = async () => {
    try {
      if (selectedQuestion) {
        // Update existing question
        await updateDoc(doc(db, 'questions', selectedQuestion.id), {
          text: formData.text,
          type: formData.type || 'text',
        });
      } else {
        // Add new question
        await addDoc(collection(db, 'questions'), {
          text: formData.text,
          type: 'text',
          order: questions.length, // Add at the end
        });
      }
      handleClose();
      fetchQuestions();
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

  const handleMoveQuestion = async (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= questions.length) return;

    try {
      const newQuestions = [...questions];
      const [movedQuestion] = newQuestions.splice(fromIndex, 1);
      newQuestions.splice(toIndex, 0, movedQuestion);

      // Update orders in Firestore
      const updates = newQuestions.map((question, index) =>
        updateDoc(doc(db, 'questions', question.id), { order: index })
      );
      await Promise.all(updates);

      setQuestions(newQuestions);
    } catch (error) {
      console.error('Error reordering questions:', error);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Questions Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
        >
          Add Question
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Order</TableCell>
              <TableCell>Question</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {questions.map((question, index) => (
              <TableRow key={question.id}>
                <TableCell>
                  <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                    <IconButton
                      size="small"
                      onClick={() => handleMoveQuestion(index, index - 1)}
                      disabled={index === 0}
                    >
                      <UpIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleMoveQuestion(index, index + 1)}
                      disabled={index === questions.length - 1}
                    >
                      <DownIcon />
                    </IconButton>
                  </Box>
                </TableCell>
                <TableCell>{question.text}</TableCell>
                <TableCell align="right">
                  <IconButton onClick={() => handleOpen(question)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton onClick={() => handleDelete(question.id)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>
          {selectedQuestion ? 'Edit Question' : 'Add Question'}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Question"
            fullWidth
            value={formData.text}
            onChange={(e) => setFormData({ ...formData, text: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">
            {selectedQuestion ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
