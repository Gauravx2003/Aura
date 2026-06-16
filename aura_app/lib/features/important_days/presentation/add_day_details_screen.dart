import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import '../data/important_days_repository.dart';
import 'providers/new_important_day_provider.dart';
import 'important_days_list_screen.dart';

class AddDayDetailsScreen extends ConsumerStatefulWidget {
  const AddDayDetailsScreen({super.key});

  @override
  ConsumerState<AddDayDetailsScreen> createState() =>
      _AddDayDetailsScreenState();
}

class _AddDayDetailsScreenState extends ConsumerState<AddDayDetailsScreen> {
  final TextEditingController _notesController = TextEditingController();
  final ImagePicker _picker = ImagePicker();
  String? _selectedImagePath;
  bool _isLoading = false;

  final List<String> _defaultImageUrls = [
    'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=300&q=80',
    'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=300&q=80',
  ];

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    final XFile? image = await _picker.pickImage(source: ImageSource.gallery);
    if (image != null) {
      setState(() {
        _selectedImagePath = image.path;
      });
    }
  }

  Future<void> _onSave() async {
    final state = ref.read(newImportantDayProvider);
    if (state.category == null || state.occasion == null || state.date == null)
      return;

    setState(() {
      _isLoading = true;
    });

    try {
      final repository = ref.read(importantDaysRepositoryProvider);

      // In a real app, if the user picks a default URL, we might handle it differently
      // (e.g. download and upload as file, or pass URL directly).
      // Here, if _selectedImagePath is a network URL, we might just skip the attachment upload
      // for now, or just focus on local file uploads if we only upload files.
      // Let's assume if it starts with 'http' we pass it somehow, or we just pass null for attachmentPath.
      String? attachmentPath;
      if (_selectedImagePath != null &&
          !_selectedImagePath!.startsWith('http')) {
        attachmentPath = _selectedImagePath;
      }

      await repository.createImportantDay(
        title: state.occasion!,
        labelCategory: state.category!,
        customLabel: state.category == 'custom' ? state.occasion : null,
        eventDate: state.date!,
        notes: _notesController.text.trim(),
        attachmentPath: attachmentPath,
      );

      // Refresh list
      ref.invalidate(importantDaysProvider);

      // Navigate back to the list screen, removing all wizard screens
      if (mounted) {
        Navigator.of(context).popUntil((route) => route.isFirst);
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const ImportantDaysListScreen()),
        );
        ref.read(newImportantDayProvider.notifier).reset();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error saving important day: $e')),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(newImportantDayProvider);
    final occasionTitle = state.occasion ?? '';
    final dateText = state.date != null
        ? DateFormat('E, d MMM yyyy').format(state.date!)
        : '';

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Color(0xFF39B581)),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: const Text(
          'New Important Day',
          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          children: [
            const CircleAvatar(
              radius: 30,
              backgroundColor: Color(0xFF1E1E1E),
              child: Icon(Icons.favorite, color: Color(0xFF39B581), size: 30),
            ),
            const SizedBox(height: 16),
            Text(
              occasionTitle,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 24,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              dateText,
              style: const TextStyle(color: Colors.white70, fontSize: 16),
            ),
            const SizedBox(height: 32),

            // Photo Selection
            GestureDetector(
              onTap: _pickImage,
              child: Container(
                width: double.infinity,
                height: 80,
                decoration: BoxDecoration(
                  color: const Color(
                    0xFF5BA4E5,
                  ).withOpacity(0.2), // Just a tint for the placeholder
                  borderRadius: BorderRadius.circular(16),
                  image:
                      _selectedImagePath != null &&
                          !_selectedImagePath!.startsWith('http')
                      ? DecorationImage(
                          image: FileImage(File(_selectedImagePath!)),
                          fit: BoxFit.cover,
                          colorFilter: ColorFilter.mode(
                            Colors.black.withOpacity(0.5),
                            BlendMode.darken,
                          ),
                        )
                      : null,
                ),
                child: Center(
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.camera_alt, color: Colors.white70),
                      const SizedBox(width: 8),
                      Text(
                        _selectedImagePath != null &&
                                !_selectedImagePath!.startsWith('http')
                            ? 'Change Photo...'
                            : 'Tap to Select Photo...',
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 16,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            const SizedBox(height: 24),
            const Text(
              'Or Pick a Default Photo',
              style: TextStyle(color: Colors.white),
            ),
            const SizedBox(height: 16),

            SizedBox(
              height: 100,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _defaultImageUrls.length,
                separatorBuilder: (context, index) => const SizedBox(width: 16),
                itemBuilder: (context, index) {
                  final url = _defaultImageUrls[index];
                  final isSelected = _selectedImagePath == url;
                  return GestureDetector(
                    onTap: () {
                      setState(() {
                        _selectedImagePath = url;
                      });
                    },
                    child: Container(
                      width: 100,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(16),
                        border: isSelected
                            ? Border.all(
                                color: const Color(0xFF39B581),
                                width: 3,
                              )
                            : null,
                        image: DecorationImage(
                          image: NetworkImage(url),
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 32),
            const Align(
              alignment: Alignment.centerLeft,
              child: Text(
                'Add a Note',
                style: TextStyle(color: Colors.white, fontSize: 16),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _notesController,
              maxLines: 4,
              style: const TextStyle(color: Colors.white),
              decoration: InputDecoration(
                hintText: 'Enter Text...',
                hintStyle: const TextStyle(color: Colors.white54),
                filled: true,
                fillColor: const Color(0xFF1E1E1E),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide.none,
                ),
              ),
            ),

            const SizedBox(height: 32),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF39B581),
                minimumSize: const Size(double.infinity, 50),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(25),
                ),
              ),
              onPressed: _isLoading ? null : _onSave,
              child: _isLoading
                  ? const SizedBox(
                      width: 24,
                      height: 24,
                      child: CircularProgressIndicator(
                        color: Colors.black,
                        strokeWidth: 2,
                      ),
                    )
                  : const Text(
                      'Continue',
                      style: TextStyle(
                        color: Colors.black,
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
