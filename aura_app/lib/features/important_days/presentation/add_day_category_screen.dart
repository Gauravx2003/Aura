import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'providers/new_important_day_provider.dart';
import 'add_day_occasion_screen.dart';

class AddDayCategoryScreen extends ConsumerWidget {
  const AddDayCategoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categories = [
      {'id': 'birthday', 'label': 'Birthday', 'icon': Icons.cake, 'color': const Color(0xFF39B581)},
      {'id': 'relationship', 'label': 'Relationship', 'icon': Icons.favorite, 'color': const Color(0xFF39B581)},
      {'id': 'family', 'label': 'Family', 'icon': Icons.family_restroom, 'color': const Color(0xFF39B581)},
      {'id': 'travel', 'label': 'Travel', 'icon': Icons.flight, 'color': const Color(0xFF39B581)},
      {'id': 'home', 'label': 'Home', 'icon': Icons.home, 'color': const Color(0xFF39B581)},
      {'id': 'work', 'label': 'Work', 'icon': Icons.work, 'color': const Color(0xFF39B581)},
      {'id': 'education', 'label': 'Education', 'icon': Icons.school, 'color': const Color(0xFF39B581)},
      {'id': 'custom', 'label': 'Create Your Own', 'icon': Icons.add, 'color': const Color(0xFF39B581)},
    ];

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Color(0xFF39B581)),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: Column(
        children: [
          const SizedBox(height: 20),
          const Center(
            child: Text(
              'Important Day',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 24,
              ),
            ),
          ),
          const Padding(
            padding: EdgeInsets.all(16.0),
            child: Text(
              'Add an important day to be reminded of it and see the countdown.',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: Colors.white70,
                fontSize: 16,
              ),
            ),
          ),
          Expanded(
            child: GridView.builder(
              padding: const EdgeInsets.all(16.0),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 16.0,
                mainAxisSpacing: 16.0,
                childAspectRatio: 1.2,
              ),
              itemCount: categories.length,
              itemBuilder: (context, index) {
                final category = categories[index];
                final isCustom = category['id'] == 'custom';

                return GestureDetector(
                  onTap: () {
                    ref.read(newImportantDayProvider.notifier).setCategory(category['id'] as String);
                    Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const AddDayOccasionScreen()),
                    );
                  },
                  child: Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFF1E1E1E),
                      borderRadius: BorderRadius.circular(16),
                      border: isCustom ? Border.all(color: const Color(0xFF39B581)) : null,
                    ),
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(
                          category['icon'] as IconData,
                          color: category['color'] as Color,
                          size: 32,
                        ),
                        const Spacer(),
                        Text(
                          category['label'] as String,
                          style: TextStyle(
                            color: isCustom ? const Color(0xFF39B581) : Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
