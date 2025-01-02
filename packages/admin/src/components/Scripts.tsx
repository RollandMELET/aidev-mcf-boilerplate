import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Divider,
  Grid,
  Button,
  DialogActions,
  DialogContentText
} from '@mui/material';
import { Close as CloseIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { collection, getDocs, doc, getDoc, query, where, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../config/firebase';

interface Script {
  id: string;
  userId: string;
  userEmail?: string;
  updatedAt?: any;
  content?: string;
}

interface Answer {
  id: string;
  questionId: string;
  text: string;
  question?: string;
  scriptId: string;
  date: any;
}

interface UserDetails {
  firstName: string;
  lastName: string;
  companyName: string;
}

interface ScriptDialogProps {
  open: boolean;
  onClose: () => void;
  script: Script | null;
}

const ScriptDialog: React.FC<ScriptDialogProps> = ({ open, onClose, script }) => {
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [userDetails, setUserDetails] = useState<UserDetails | null>(null);

  useEffect(() => {
    const fetchAnswersAndQuestions = async () => {
      if (!script) return;
      
      setLoading(true);
      try {
        // Fetch answers for this script
        const answersQuery = query(
          collection(db, 'answers'),
          where('scriptId', '==', script.id)
        );
        const answersSnapshot = await getDocs(answersQuery);
        console.log('Found answers:', answersSnapshot.docs.length);
        
        // Get all answers and fetch their corresponding questions
        const answersWithQuestions = await Promise.all(
          answersSnapshot.docs.map(async (answerDoc) => {
            const answerData = answerDoc.data();
            console.log('Answer data:', answerData);
            
            // Fetch the question
            const questionDoc = await getDoc(doc(db, 'questions', answerData.questionId));
            const questionData = questionDoc.exists() ? questionDoc.data() : null;
            console.log('Question data:', questionData);
            
            return {
              id: answerDoc.id,
              questionId: answerData.questionId,
              text: answerData.text,
              question: questionData?.text || 'Question not found',
              scriptId: answerData.scriptId,
              date: answerData.date
            };
          })
        );

        // Sort answers by date if available
        answersWithQuestions.sort((a, b) => {
          if (!a.date || !b.date) return 0;
          return a.date.seconds - b.date.seconds;
        });

        console.log('Final answers with questions:', answersWithQuestions);
        setAnswers(answersWithQuestions);
      } catch (error) {
        console.error('Error fetching answers and questions:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchUserDetails = async () => {
      if (!script) return;
      
      try {
        // Fetch user details
        const userDoc = await getDoc(doc(db, 'users', script.userId));
        if (userDoc.exists()) {
          const userData = userDoc.data() as UserDetails;
          setUserDetails(userData);
        }
      } catch (error) {
        console.error('Error fetching user details:', error);
      }
    };

    fetchAnswersAndQuestions();
    fetchUserDetails();
  }, [script]);

  if (!script) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Script Details</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent>
        <Box mb={4}>
          <Typography variant="subtitle2" color="textSecondary" gutterBottom>
            User Information
          </Typography>
          <Paper 
            variant="outlined" 
            sx={{ 
              p: 3,
              backgroundColor: '#f8f9fa',
              borderRadius: 2
            }}
          >
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Typography variant="caption" color="textSecondary">
                  Email
                </Typography>
                <Typography variant="body1" gutterBottom>
                  {script.userEmail}
                </Typography>
              </Grid>
              {userDetails && (
                <>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="textSecondary">
                      First Name
                    </Typography>
                    <Typography variant="body1" gutterBottom>
                      {userDetails.firstName}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="textSecondary">
                      Last Name
                    </Typography>
                    <Typography variant="body1" gutterBottom>
                      {userDetails.lastName}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="caption" color="textSecondary">
                      Company
                    </Typography>
                    <Typography variant="body1" gutterBottom>
                      {userDetails.companyName}
                    </Typography>
                  </Grid>
                </>
              )}
            </Grid>
          </Paper>
        </Box>

        <Box mb={4}>
          <Typography variant="subtitle2" color="textSecondary" gutterBottom>
            Sales Script
          </Typography>
          <Paper 
            variant="outlined" 
            sx={{ 
              p: 4,
              backgroundColor: '#ffffff',
              borderRadius: 2,
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
              '& .script-content': {
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordWrap: 'break-word',
                fontFamily: '"Source Sans Pro", "Helvetica", "Arial", sans-serif',
                fontSize: '1.1rem',
                lineHeight: 1.8,
                color: '#2c3e50',
                letterSpacing: '0.01em',
                '& p': {
                  marginBottom: '1.2em'
                }
              }
            }}
          >
            <div 
              className="script-content"
              style={{ 
                padding: '1rem',
                backgroundColor: '#ffffff',
                borderRadius: '4px'
              }}
            >
              {script.content || 'No script generated'}
            </div>
          </Paper>
        </Box>

        <Box>
          <Typography variant="subtitle2" color="textSecondary" gutterBottom sx={{ mb: 2 }}>
            Questions & Answers
          </Typography>
          {loading ? (
            <Box display="flex" justifyContent="center" p={2}>
              <CircularProgress size={24} />
            </Box>
          ) : (
            <List sx={{ 
              bgcolor: '#f8f9fa', 
              borderRadius: 2,
              border: '1px solid rgba(0, 0, 0, 0.12)'
            }}>
              {answers.map((answer, index) => (
                <React.Fragment key={answer.id}>
                  <ListItem sx={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <Box width="100%" mb={1}>
                      <Typography variant="subtitle2" color="primary">
                        Question {index + 1}
                      </Typography>
                      <Typography variant="body1" sx={{ mt: 0.5 }}>
                        {answer.question}
                      </Typography>
                    </Box>
                    <Box width="100%">
                      <Typography variant="subtitle2" color="textSecondary">
                        Answer
                      </Typography>
                      <Typography variant="body1" sx={{ mt: 0.5 }}>
                        {answer.text || 'No answer provided'}
                      </Typography>
                    </Box>
                  </ListItem>
                  {index < answers.length - 1 && <Divider component="li" />}
                </React.Fragment>
              ))}
              {answers.length === 0 && !loading && (
                <ListItem>
                  <ListItemText 
                    primary="No answers found for this script" 
                    sx={{ textAlign: 'center', color: 'text.secondary' }}
                  />
                </ListItem>
              )}
            </List>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export const Scripts = () => {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScript, setSelectedScript] = useState<Script | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [scriptToDelete, setScriptToDelete] = useState<Script | null>(null);

  const fetchUserEmail = async (userId: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        return userDoc.data().email;
      }
      return 'Unknown User';
    } catch (error) {
      console.error('Error fetching user:', error);
      return 'Unknown User';
    }
  };

  const fetchScripts = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'scripts'));
      const scriptsData = await Promise.all(
        querySnapshot.docs.map(async (doc) => {
          const data = doc.data();
          const userEmail = await fetchUserEmail(data.userId);
          return {
            id: doc.id,
            ...data,
            userEmail,
          };
        })
      ) as Script[];

      scriptsData.sort((a, b) => {
        const dateA = a.updatedAt?.toDate() || new Date(0);
        const dateB = b.updatedAt?.toDate() || new Date(0);
        return dateB.getTime() - dateA.getTime();
      });

      setScripts(scriptsData);
    } catch (error) {
      console.error('Error fetching scripts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScripts();
  }, []);

  const handleRowClick = (script: Script) => {
    setSelectedScript(script);
    setDialogOpen(true);
  };

  const handleDeleteClick = (event: React.MouseEvent, script: Script) => {
    event.stopPropagation(); // Prevent row click
    setScriptToDelete(script);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!scriptToDelete) return;

    try {
      setLoading(true);
      const batch = writeBatch(db);

      // Delete related answers
      const answersQuery = query(
        collection(db, 'answers'),
        where('scriptId', '==', scriptToDelete.id)
      );
      const answersSnapshot = await getDocs(answersQuery);
      answersSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      // Delete the script
      batch.delete(doc(db, 'scripts', scriptToDelete.id));

      // Commit the batch
      await batch.commit();

      // Update local state
      setScripts(scripts.filter(s => s.id !== scriptToDelete.id));
      setDeleteDialogOpen(false);
      setScriptToDelete(null);
    } catch (error) {
      console.error('Error deleting script and answers:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">
          Scripts Management
        </Typography>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Last Updated</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {scripts.map((script) => (
              <TableRow 
                key={script.id}
                onClick={() => handleRowClick(script)}
                sx={{ 
                  cursor: 'pointer',
                  '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
                }}
              >
                <TableCell>{script.userEmail}</TableCell>
                <TableCell>
                  {script.updatedAt?.toDate().toLocaleString() || 'N/A'}
                </TableCell>
                <TableCell align="right">
                  <IconButton 
                    onClick={(e) => handleDeleteClick(e, script)}
                    size="small"
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <ScriptDialog 
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        script={selectedScript}
      />

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this script? This will also delete all related answers. This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
