import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import '../../entries/data/entry_repository.dart';
import '../../entries/data/entry.dart';
import 'widgets/bottom_nav_bar.dart';
import 'widgets/add_entry_overlay.dart';
import 'widgets/calendar_view.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _bottomNavIndex = 0;
  DateTime _currentDate = DateTime.now();
  bool _hideGoals = false;

  void _changeMonth(int offset) {
    setState(() {
      _currentDate = DateTime(_currentDate.year, _currentDate.month + offset, 1);
    });
  }

  @override
  Widget build(BuildContext context) {
    // Note: The reference image shows a dark theme. We can override or apply styling directly here.
    return Scaffold(
      backgroundColor: Colors.black, // Dark background
      appBar: _buildAppBar(),
      body: _buildBody(),
      bottomNavigationBar: CustomBottomNavBar(
        selectedIndex: _bottomNavIndex,
        onItemTapped: (index) {
          setState(() {
            _bottomNavIndex = index;
          });
        },
        onAddTapped: () {
          showAddEntryOverlay(context);
        },
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    final monthYearStr = DateFormat('MMMM yyyy').format(_currentDate);

    return AppBar(
      backgroundColor: Colors.black,
      elevation: 0,
      centerTitle: true,
      leading: IconButton(
        icon: const Icon(Icons.menu, color: Colors.white), // Drawer icon or some logo
        onPressed: () {},
      ),
      title: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconButton(
            icon: const Icon(Icons.chevron_left, color: Colors.white),
            onPressed: () => _changeMonth(-1),
          ),
          Text(
            monthYearStr,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 18,
              fontWeight: FontWeight.bold,
            ),
          ),
          IconButton(
            icon: const Icon(Icons.chevron_right, color: Colors.white),
            onPressed: () => _changeMonth(1),
          ),
        ],
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.search, color: Color(0xFF39B581)), // Green search icon
          onPressed: () {},
        ),
      ],
    );
  }

  Widget _buildBody() {
    final entriesAsync = ref.watch(monthlyEntriesProvider(_currentDate));

    return entriesAsync.when(
      data: (data) {
        if (_bottomNavIndex == 2) {
          return CustomScrollView(
            slivers: [
              CalendarView(currentDate: _currentDate, logs: data.logs),
            ],
          );
        }
        
        return CustomScrollView(
          slivers: [
            _buildGoalsSection(data.streak),
            _buildEntriesList(data.logs),
          ],
        );
      },
      loading: () => const Center(child: CircularProgressIndicator(color: Color(0xFF39B581))),
      error: (error, stack) => Center(
        child: Text(
          'Error loading logs: $error',
          style: const TextStyle(color: Colors.red),
        ),
      ),
    );
  }

  Widget _buildGoalsSection(StreakData? streak) {
    if (_hideGoals) {
      return SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Row(
                children: [
                  Icon(Icons.rocket_launch, color: Colors.white70, size: 20),
                  SizedBox(width: 8),
                  Text('Goals', style: TextStyle(color: Colors.white, fontSize: 16)),
                ],
              ),
              TextButton(
                onPressed: () => setState(() => _hideGoals = false),
                child: const Text('Show', style: TextStyle(color: Color(0xFF39B581))),
              ),
            ],
          ),
        ),
      );
    }

    final currentStreak = streak?.currentStreak ?? 0;

    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16.0),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Row(
                  children: [
                    Icon(Icons.rocket_launch, color: Colors.white70, size: 20),
                    SizedBox(width: 8),
                    Text('Goals', style: TextStyle(color: Colors.white, fontSize: 16)),
                  ],
                ),
                TextButton(
                  onPressed: () => setState(() => _hideGoals = true),
                  child: const Text('Hide', style: TextStyle(color: Color(0xFF39B581))),
                ),
              ],
            ),
            Container(
              decoration: BoxDecoration(
                color: const Color(0xFF1E1E1E), // Dark grey card
                borderRadius: BorderRadius.circular(16),
              ),
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: const BoxDecoration(
                      color: Color(0xFF39B581),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.check, color: Colors.black),
                  ),
                  const SizedBox(width: 16),
                  const Icon(Icons.accessibility_new, color: Color(0xFF39B581)), // Exercise icon proxy
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Exercise',
                          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16),
                        ),
                        Text(
                          '$currentStreak-Day Streak',
                          style: const TextStyle(color: Colors.white70, fontSize: 14),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right, color: Colors.white54),
                ],
              ),
            ),
            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }

  Widget _buildEntriesList(List<DailyEntry> logs) {
    if (logs.isEmpty) {
      return const SliverToBoxAdapter(
        child: Center(
          child: Padding(
            padding: EdgeInsets.all(32.0),
            child: Text(
              'No entries for this month yet. ✌️',
              style: TextStyle(color: Colors.white54, fontSize: 16),
            ),
          ),
        ),
      );
    }

    return SliverList(
      delegate: SliverChildBuilderDelegate(
        (context, index) {
          final log = logs[index];
          Widget separator = const SizedBox.shrink();

          if (index < logs.length - 1) {
            final nextLog = logs[index + 1];
            final currentDate = DateTime.parse(log.logDate);
            final previousDate = DateTime.parse(nextLog.logDate);
            
            final difference = currentDate.difference(previousDate).inDays;
            if (difference > 1) {
              final missingDays = difference - 1;
              separator = Padding(
                padding: const EdgeInsets.symmetric(vertical: 16.0),
                child: Center(
                  child: Text(
                    '$missingDays Days Missing',
                    style: const TextStyle(color: Colors.white54, fontSize: 14),
                  ),
                ),
              );
            }
          } else if (index == logs.length - 1) {
            separator = const Padding(
              padding: EdgeInsets.symmetric(vertical: 32.0),
              child: Column(
                children: [
                  Text(
                    'This has been your first entry.',
                    style: TextStyle(color: Colors.white54, fontSize: 14),
                  ),
                  SizedBox(height: 16),
                  Text('✌️', style: TextStyle(fontSize: 32)),
                ],
              ),
            );
          }

          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0),
            child: Column(
              children: [
                _buildEntryCard(log),
                separator,
              ],
            ),
          );
        },
        childCount: logs.length,
      ),
    );
  }

  Widget _buildEntryCard(DailyEntry log) {
    final date = DateTime.parse(log.logDate);
    final dateStr = DateFormat('EEEE, d MMMM').format(date).toUpperCase();
    final timeStr = DateFormat('h:mm a').format(log.createdAt).toLowerCase();

    // Mapping mood score to colors and text proxy
    Color moodColor;
    String moodText;
    IconData moodIcon;

    if (log.moodScore >= 4) {
      moodColor = const Color(0xFF8CC63F); // Light green
      moodText = log.moodScore == 5 ? 'rad' : 'good';
      moodIcon = Icons.sentiment_very_satisfied;
    } else if (log.moodScore == 3) {
      moodColor = Colors.orange;
      moodText = 'meh';
      moodIcon = Icons.sentiment_neutral;
    } else {
      moodColor = const Color(0xFFE84142); // Red
      moodText = log.moodScore == 1 ? 'awful' : 'bad';
      moodIcon = Icons.sentiment_very_dissatisfied;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 8.0),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF1E1E1E),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Custom Mood Icon proxy
          Container(
            width: 50,
            height: 50,
            decoration: BoxDecoration(
              color: moodColor,
              shape: BoxShape.circle,
            ),
            child: Icon(moodIcon, color: Colors.black, size: 30),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      date.difference(DateTime.now()).inDays == 0
                          ? 'TODAY, ${DateFormat('d MMMM').format(date).toUpperCase()}'
                          : dateStr,
                      style: const TextStyle(color: Colors.white54, fontSize: 12, letterSpacing: 0.5),
                    ),
                    const Icon(Icons.more_horiz, color: Colors.white54, size: 20),
                  ],
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Text(
                      moodText,
                      style: TextStyle(
                        color: moodColor,
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      timeStr,
                      style: const TextStyle(color: Colors.white54, fontSize: 14),
                    ),
                  ],
                ),
                if (log.habits.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: log.habits.map((habit) {
                      return Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          // Proxy icon for habit
                          Icon(Icons.check_circle_outline, color: moodColor, size: 16),
                          const SizedBox(width: 4),
                          Text(
                            habit.habitName,
                            style: const TextStyle(color: Colors.white70, fontSize: 14),
                          ),
                        ],
                      );
                    }).toList(),
                  ),
                ],
                if (log.notes != null && log.notes!.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    log.notes!,
                    style: const TextStyle(color: Colors.white, fontSize: 16),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
