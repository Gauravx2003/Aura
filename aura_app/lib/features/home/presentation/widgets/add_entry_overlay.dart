import 'package:aura_app/features/important_days/presentation/important_days_list_screen.dart';
import 'package:flutter/material.dart';
import '../../../entries/presentation/mood_selection_screen.dart';
// ignore: unused_import
import '../../important_days/presentation/important_days_list_screen.dart';

class AddEntryOverlay extends StatelessWidget {
  final VoidCallback onClose;

  const AddEntryOverlay({super.key, required this.onClose});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black.withOpacity(0.85),
      body: Stack(
        children: [
          // Close button at bottom
          Positioned(
            bottom: 30,
            left: 0,
            right: 0,
            child: GestureDetector(
              onTap: onClose,
              child: Center(
                child: Container(
                  width: 65,
                  height: 65,
                  decoration: BoxDecoration(
                    color: const Color(0xFF39B581),
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.black, width: 3),
                  ),
                  child: const Icon(Icons.close, color: Colors.black, size: 36),
                ),
              ),
            ),
          ),
          // Today (center)
          Positioned(
            bottom: 140,
            left: 0,
            right: 0,
            child: _buildOption(
              context,
              icon: Icons.access_time_filled,
              color: const Color(0xFF5BA4E5),
              label: 'Today',
              onTap: () {
                Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) =>
                        MoodSelectionScreen(initialDate: DateTime.now()),
                  ),
                );
              },
            ),
          ),
          // Yesterday (bottom left)
          Positioned(
            bottom: 90,
            left: 60,
            child: _buildOption(
              context,
              icon: Icons.arrow_back,
              color: const Color(0xFF39B581),
              label: 'Yesterday',
              onTap: () {
                Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) => MoodSelectionScreen(
                      initialDate: DateTime.now().subtract(
                        const Duration(days: 1),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
          // Other day (bottom right)
          Positioned(
            bottom: 90,
            right: 60,
            child: _buildOption(
              context,
              icon: Icons.calendar_today,
              color: const Color(0xFFF68C2C),
              label: 'Other day',
              onTap: () async {
                final date = await showDatePicker(
                  context: context,
                  initialDate: DateTime.now(),
                  firstDate: DateTime(2000),
                  lastDate: DateTime.now(),
                );
                if (date != null) {
                  if (context.mounted) {
                    Navigator.of(context).pushReplacement(
                      MaterialPageRoute(
                        builder: (_) => MoodSelectionScreen(initialDate: date),
                      ),
                    );
                  }
                }
              },
            ),
          ),
          // New Goal (top left)
          Positioned(
            bottom: 240,
            left: 60,
            child: _buildOption(
              context,
              icon: Icons.track_changes,
              color: const Color(0xFF8CC63F),
              label: 'New Goal',
              onTap: () {
                // Stub for now
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('New Goal coming soon!')),
                );
                onClose();
              },
            ),
          ),
          // New Important Day (top right)
          Positioned(
            bottom: 240,
            right: 40,
            child: _buildOption(
              context,
              icon: Icons.star_border,
              color: const Color(0xFF39B581),
              label: 'New Important Day',
              onTap: () {
                onClose();
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => const ImportantDaysListScreen(),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildOption(
    BuildContext context, {
    required IconData icon,
    required Color color,
    required String label,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 75,
            height: 75,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            child: Icon(icon, color: Colors.black, size: 32),
          ),
          const SizedBox(height: 8),
          Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}

void showAddEntryOverlay(BuildContext context) {
  showGeneralDialog(
    context: context,
    pageBuilder: (context, animation, secondaryAnimation) {
      return AddEntryOverlay(onClose: () => Navigator.of(context).pop());
    },
    barrierDismissible: true,
    barrierLabel: 'Dismiss',
    barrierColor: Colors.transparent,
    transitionDuration: const Duration(milliseconds: 200),
    transitionBuilder: (context, animation, secondaryAnimation, child) {
      return FadeTransition(opacity: animation, child: child);
    },
  );
}
