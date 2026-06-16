import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:record/record.dart';
import 'package:path_provider/path_provider.dart';
import 'dart:io';

import '../../habits/data/habit_repository.dart';
import '../data/entry_repository.dart';

class ActivityDetailsScreen extends ConsumerStatefulWidget {
  final DateTime logDate;
  final int moodScore;

  const ActivityDetailsScreen({
    super.key,
    required this.logDate,
    required this.moodScore,
  });

  @override
  ConsumerState<ActivityDetailsScreen> createState() => _ActivityDetailsScreenState();
}

class _ActivityDetailsScreenState extends ConsumerState<ActivityDetailsScreen> {
  final Set<String> _selectedHabitIds = {};
  final TextEditingController _notesController = TextEditingController();
  
  File? _selectedImage;
  String? _recordedAudioPath;
  
  bool _isRecording = false;
  AudioRecorder? _audioRecorder;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
  }

  @override
  void dispose() {
    _notesController.dispose();
    _audioRecorder?.dispose();
    super.dispose();
  }

  Future<void> _pickImage(ImageSource source) async {
    final picker = ImagePicker();
    final pickedFile = await picker.pickImage(source: source);
    if (pickedFile != null) {
      setState(() {
        _selectedImage = File(pickedFile.path);
        _recordedAudioPath = null; // Can only have one attachment in this setup
      });
    }
  }

  Future<void> _toggleRecording() async {
    _audioRecorder ??= AudioRecorder();
    
    if (_isRecording) {
      final path = await _audioRecorder!.stop();
      setState(() {
        _isRecording = false;
        _recordedAudioPath = path;
        _selectedImage = null; // Can only have one attachment
      });
    } else {
      if (await _audioRecorder!.hasPermission()) {
        final dir = await getApplicationDocumentsDirectory();
        final filePath = '${dir.path}/memo_${DateTime.now().millisecondsSinceEpoch}.m4a';
        
        await _audioRecorder!.start(
          const RecordConfig(encoder: AudioEncoder.aacLc),
          path: filePath,
        );
        setState(() {
          _isRecording = true;
          _recordedAudioPath = null;
        });
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Microphone permission denied')),
          );
        }
      }
    }
  }

  Future<void> _saveEntry() async {
    if (_isSaving) return;

    setState(() {
      _isSaving = true;
    });

    try {
      final repository = ref.read(entryRepositoryProvider);
      
      String? attachmentPath;
      if (_selectedImage != null) attachmentPath = _selectedImage!.path;
      if (_recordedAudioPath != null) attachmentPath = _recordedAudioPath;

      await repository.createEntry(
        logDate: widget.logDate,
        moodScore: widget.moodScore,
        notes: _notesController.text,
        habitIds: _selectedHabitIds.toList(),
        attachmentPath: attachmentPath,
      );

      if (mounted) {
        // Pop all the way back to HomeScreen
        Navigator.of(context).popUntil((route) => route.isFirst);
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error saving entry: $e')),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isSaving = false;
        });
      }
    }
  }

  // Helper method to get icon data by string name
  IconData _getIconData(String iconName) {
    switch (iconName) {
      case 'family': return Icons.family_restroom;
      case 'friends': return Icons.people;
      case 'date': return Icons.favorite;
      case 'exercise': return Icons.fitness_center;
      case 'sport': return Icons.sports_basketball;
      case 'sleep early': return Icons.bed;
      case 'eat healthy': return Icons.restaurant;
      case 'relax': return Icons.weekend;
      case 'movies': return Icons.movie;
      case 'read': return Icons.menu_book;
      case 'gaming': return Icons.sports_esports;
      case 'cleaning': return Icons.cleaning_services;
      case 'shopping': return Icons.shopping_cart;
      default: return Icons.check_circle_outline;
    }
  }

  @override
  Widget build(BuildContext context) {
    final habitsAsync = ref.watch(habitsProvider);

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Color(0xFF5BA4E5)),
          onPressed: () => Navigator.of(context).pop(),
        ),
        actions: [
          TextButton.icon(
            onPressed: _saveEntry,
            icon: const Icon(Icons.check_circle, color: Color(0xFF39B581)),
            label: const Text('Save', style: TextStyle(color: Color(0xFF39B581), fontSize: 16)),
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'What have you been up to?',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              
              // Habits Grid
              habitsAsync.when(
                data: (habits) {
                  return Wrap(
                    spacing: 20,
                    runSpacing: 24,
                    alignment: WrapAlignment.center,
                    children: [
                      ...habits.map((habit) {
                        final isSelected = _selectedHabitIds.contains(habit.id);
                        return GestureDetector(
                          onTap: () {
                            setState(() {
                              if (isSelected) {
                                _selectedHabitIds.remove(habit.id);
                              } else {
                                _selectedHabitIds.add(habit.id);
                              }
                            });
                          },
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 55,
                                height: 55,
                                decoration: BoxDecoration(
                                  color: isSelected ? const Color(0xFF39B581).withOpacity(0.2) : Colors.transparent,
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: isSelected ? const Color(0xFF39B581) : Colors.white24,
                                    width: 1.5,
                                  ),
                                ),
                                child: Stack(
                                  alignment: Alignment.center,
                                  children: [
                                    Icon(
                                      _getIconData(habit.icon),
                                      color: const Color(0xFF39B581),
                                      size: 28,
                                    ),
                                    if (isSelected)
                                      const Positioned(
                                        top: 0,
                                        right: 0,
                                        child: Icon(Icons.check_circle, color: Color(0xFF39B581), size: 16),
                                      ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                habit.name,
                                style: const TextStyle(color: Colors.white70, fontSize: 12),
                              ),
                            ],
                          ),
                        );
                      }),
                      // Add More Things Stub
                      Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 55,
                            height: 55,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white24, width: 1.5),
                            ),
                            child: const Icon(Icons.add, color: Colors.white54, size: 28),
                          ),
                          const SizedBox(height: 8),
                          const Text('edit/new', style: TextStyle(color: Colors.white70, fontSize: 12)),
                        ],
                      ),
                    ],
                  );
                },
                loading: () => const Center(child: CircularProgressIndicator(color: Color(0xFF39B581))),
                error: (e, st) => Center(child: Text('Error loading habits: $e', style: const TextStyle(color: Colors.red))),
              ),
              
              const SizedBox(height: 32),
              
              OutlinedButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.add_circle_outline, color: Color(0xFF39B581)),
                label: const Text('Add More Things to Track', style: TextStyle(color: Color(0xFF39B581))),
                style: OutlinedButton.styleFrom(
                  side: const BorderSide(color: Color(0xFF39B581)),
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
              ),

              const SizedBox(height: 32),
              
              // Quick Note
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.notes, color: Colors.white70, size: 20),
                      SizedBox(width: 8),
                      Text('Quick Note', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
                    ],
                  ),
                  TextButton(
                    onPressed: () {},
                    child: const Text('Open Full Note', style: TextStyle(color: Color(0xFF39B581))),
                  ),
                ],
              ),
              TextField(
                controller: _notesController,
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  hintText: 'Add Note...',
                  hintStyle: const TextStyle(color: Colors.white24),
                  filled: true,
                  fillColor: const Color(0xFF1E1E1E),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide.none,
                  ),
                ),
                maxLines: 3,
                minLines: 1,
              ),

              const SizedBox(height: 24),

              // Photo
              const Row(
                children: [
                  Icon(Icons.camera_alt, color: Colors.white70, size: 20),
                  SizedBox(width: 8),
                  Text('Photo', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
                ],
              ),
              const SizedBox(height: 12),
              if (_selectedImage != null)
                Stack(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.file(_selectedImage!, height: 150, width: double.infinity, fit: BoxFit.cover),
                    ),
                    Positioned(
                      top: 8,
                      right: 8,
                      child: IconButton(
                        icon: const Icon(Icons.close, color: Colors.white),
                        onPressed: () => setState(() => _selectedImage = null),
                      ),
                    ),
                  ],
                )
              else
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => _pickImage(ImageSource.camera),
                        icon: const Icon(Icons.camera_alt, color: Colors.white),
                        label: const Text('Take Photo', style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF1E1E1E),
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => _pickImage(ImageSource.gallery),
                        icon: const Icon(Icons.photo_library, color: Colors.white),
                        label: const Text('From Gallery', style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF1E1E1E),
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ),
                  ],
                ),

              const SizedBox(height: 24),

              // Voice Memo
              const Row(
                children: [
                  Icon(Icons.mic, color: Colors.white70, size: 20),
                  SizedBox(width: 8),
                  Text('Voice Memo', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
                ],
              ),
              const SizedBox(height: 12),
              if (_recordedAudioPath != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF1E1E1E),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.audiotrack, color: Color(0xFF39B581)),
                      const SizedBox(width: 8),
                      const Expanded(child: Text('Voice Memo Recorded', style: TextStyle(color: Colors.white))),
                      IconButton(
                        icon: const Icon(Icons.delete, color: Colors.red),
                        onPressed: () => setState(() => _recordedAudioPath = null),
                      ),
                    ],
                  ),
                )
              else
                ElevatedButton(
                  onPressed: _toggleRecording,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1E1E1E),
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        _isRecording ? 'Recording... Tap to Stop' : 'Tap to Record',
                        style: TextStyle(color: _isRecording ? Colors.red : Colors.white),
                      ),
                      const SizedBox(width: 8),
                      Icon(
                        _isRecording ? Icons.stop : Icons.mic,
                        color: _isRecording ? Colors.red : const Color(0xFF39B581),
                      ),
                    ],
                  ),
                ),

              const SizedBox(height: 60),

              // Save Button Area
              if (_isSaving)
                const Center(child: CircularProgressIndicator(color: Color(0xFF39B581)))
              else
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const SizedBox(width: 80), // spacing offset
                    GestureDetector(
                      onTap: _saveEntry,
                      child: Column(
                        children: [
                          Container(
                            width: 70,
                            height: 70,
                            decoration: const BoxDecoration(
                              color: Color(0xFF39B581),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(Icons.check, color: Colors.black, size: 40),
                          ),
                          const SizedBox(height: 8),
                          const Text('Save', style: TextStyle(color: Color(0xFF39B581), fontWeight: FontWeight.bold)),
                        ],
                      ),
                    ),
                    const SizedBox(width: 20),
                    Column(
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(color: const Color(0xFF39B581)),
                          ),
                          child: const Icon(Icons.edit, color: Color(0xFF39B581), size: 20),
                        ),
                        const SizedBox(height: 8),
                        const Text('Edit Activities', style: TextStyle(color: Color(0xFF39B581))),
                      ],
                    ),
                  ],
                ),
                
              const SizedBox(height: 40),
            ],
          ),
        ),
      ),
    );
  }
}
