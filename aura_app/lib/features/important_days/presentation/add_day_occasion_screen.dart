import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'providers/new_important_day_provider.dart';
import 'add_day_date_screen.dart';

class AddDayOccasionScreen extends ConsumerStatefulWidget {
  const AddDayOccasionScreen({super.key});

  @override
  ConsumerState<AddDayOccasionScreen> createState() => _AddDayOccasionScreenState();
}

class _AddDayOccasionScreenState extends ConsumerState<AddDayOccasionScreen> {
  String? _selectedOccasion;
  final TextEditingController _customOccasionController = TextEditingController();

  final Map<String, List<String>> _occasionsByCategory = {
    'relationship': ['First Met', 'Started Dating', 'Engagement', 'Marriage', 'Create Your Own'],
    'birthday': ['My Birthday', 'Partner\'s Birthday', 'Friend\'s Birthday', 'Create Your Own'],
    'family': ['Mother\'s Day', 'Father\'s Day', 'Parent\'s Anniversary', 'Create Your Own'],
    'travel': ['Vacation', 'Trip Abroad', 'Create Your Own'],
    'home': ['Moved In', 'Bought House', 'Create Your Own'],
    'work': ['Started Job', 'Promotion', 'Create Your Own'],
    'education': ['Graduation', 'First Day of School', 'Create Your Own'],
  };

  @override
  void dispose() {
    _customOccasionController.dispose();
    super.dispose();
  }

  void _onContinue() {
    if (_selectedOccasion == null) return;
    
    final occasion = _selectedOccasion == 'Create Your Own' 
        ? _customOccasionController.text.trim()
        : _selectedOccasion!;
        
    if (occasion.isEmpty) return;

    ref.read(newImportantDayProvider.notifier).setOccasion(occasion);
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const AddDayDateScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(newImportantDayProvider);
    final category = state.category ?? 'custom';
    final isCustomCategory = category == 'custom';

    final occasions = _occasionsByCategory[category] ?? ['Create Your Own'];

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
      body: Padding(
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
              isCustomCategory ? 'Create Your Own' : category[0].toUpperCase() + category.substring(1),
              style: const TextStyle(
                color: Colors.white,
                fontSize: 24,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 32),
            Expanded(
              child: isCustomCategory
                  ? Center(
                      child: TextField(
                        controller: _customOccasionController,
                        style: const TextStyle(color: Colors.white),
                        decoration: InputDecoration(
                          hintText: 'Enter Occasion Name',
                          hintStyle: const TextStyle(color: Colors.white54),
                          filled: true,
                          fillColor: const Color(0xFF1E1E1E),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: BorderSide.none,
                          ),
                        ),
                        onChanged: (val) {
                          setState(() {
                            _selectedOccasion = 'Create Your Own';
                          });
                        },
                      ),
                    )
                  : Container(
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E1E1E),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: ListView.separated(
                        shrinkWrap: true,
                        itemCount: occasions.length,
                        separatorBuilder: (context, index) => const Divider(color: Colors.black26),
                        itemBuilder: (context, index) {
                          final occasion = occasions[index];
                          final isSelected = _selectedOccasion == occasion;
                          return ListTile(
                            leading: Icon(
                              isSelected ? Icons.radio_button_checked : Icons.radio_button_unchecked,
                              color: isSelected ? const Color(0xFF39B581) : Colors.white54,
                            ),
                            title: Text(
                              occasion,
                              style: const TextStyle(color: Colors.white),
                            ),
                            onTap: () {
                              setState(() {
                                _selectedOccasion = occasion;
                              });
                            },
                          );
                        },
                      ),
                    ),
            ),
            if (!isCustomCategory && _selectedOccasion == 'Create Your Own') ...[
              const SizedBox(height: 16),
              TextField(
                controller: _customOccasionController,
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  hintText: 'Custom Occasion',
                  hintStyle: const TextStyle(color: Colors.white54),
                  filled: true,
                  fillColor: const Color(0xFF1E1E1E),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: BorderSide.none,
                  ),
                ),
                onChanged: (val) => setState(() {}),
              ),
            ],
            const SizedBox(height: 24),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF39B581),
                minimumSize: const Size(double.infinity, 50),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(25),
                ),
              ),
              onPressed: (_selectedOccasion != null &&
                      (_selectedOccasion != 'Create Your Own' || _customOccasionController.text.trim().isNotEmpty))
                  ? _onContinue
                  : null,
              child: const Text(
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
