import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../../entries/data/entry.dart';
import '../../../entries/presentation/mood_selection_screen.dart';

class CalendarView extends StatelessWidget {
  final DateTime currentDate;
  final List<DailyEntry> logs;

  const CalendarView({
    super.key,
    required this.currentDate,
    required this.logs,
  });

  @override
  Widget build(BuildContext context) {
    // Generate dates for the month grid
    final firstDayOfMonth = DateTime(currentDate.year, currentDate.month, 1);
    final lastDayOfMonth = DateTime(currentDate.year, currentDate.month + 1, 0);

    // Calculate how many empty slots before the first day (Monday = 1, Sunday = 7)
    // We want Monday to be the first column
    final firstWeekday = firstDayOfMonth.weekday;
    final emptySlotsBefore = firstWeekday - 1;

    // Total days to display
    final totalDays = lastDayOfMonth.day;
    final totalSlots = emptySlotsBefore + totalDays;
    
    // We can also fill empty slots at the end to complete the grid (optional)
    final emptySlotsAfter = (7 - (totalSlots % 7)) % 7;
    final gridCount = totalSlots + emptySlotsAfter;

    final today = DateTime.now();
    final todayDateOnly = DateTime(today.year, today.month, today.day);

    return SliverToBoxAdapter(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
        child: Container(
          decoration: BoxDecoration(
            color: const Color(0xFF1E1E1E), // Dark grey background
            borderRadius: BorderRadius.circular(24),
          ),
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Days of week header
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: const [
                  _WeekdayLabel('Mon'),
                  _WeekdayLabel('Tue'),
                  _WeekdayLabel('Wed'),
                  _WeekdayLabel('Thu'),
                  _WeekdayLabel('Fri'),
                  _WeekdayLabel('Sat'),
                  _WeekdayLabel('Sun'),
                ],
              ),
              const SizedBox(height: 16),
              // Grid of days
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 7,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 8,
                  childAspectRatio: 0.7, // Adjust for circle + text
                ),
                itemCount: gridCount,
                itemBuilder: (context, index) {
                  if (index < emptySlotsBefore || index >= totalSlots) {
                    // Empty slots before 1st or after last day
                    // In the image, these are sometimes shown as grey circles with dates from prev/next month
                    // Let's implement that if needed. For now, let's keep them empty or show the actual date.
                    DateTime gridDate;
                    if (index < emptySlotsBefore) {
                      gridDate = firstDayOfMonth.subtract(Duration(days: emptySlotsBefore - index));
                    } else {
                      gridDate = lastDayOfMonth.add(Duration(days: index - totalSlots + 1));
                    }
                    return _buildDayCell(
                      context: context,
                      date: gridDate,
                      isCurrentMonth: false,
                      log: null,
                      todayDateOnly: todayDateOnly,
                    );
                  }

                  // Actual days of the month
                  final dayNumber = index - emptySlotsBefore + 1;
                  final dayDate = DateTime(currentDate.year, currentDate.month, dayNumber);
                  
                  // Find log for this date
                  final dateStr = DateFormat('yyyy-MM-dd').format(dayDate);
                  final logIndex = logs.indexWhere((l) => l.logDate.startsWith(dateStr));
                  final log = logIndex != -1 ? logs[logIndex] : null;

                  return _buildDayCell(
                    context: context,
                    date: dayDate,
                    isCurrentMonth: true,
                    log: log,
                    todayDateOnly: todayDateOnly,
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildDayCell({
    required BuildContext context,
    required DateTime date,
    required bool isCurrentMonth,
    required DailyEntry? log,
    required DateTime todayDateOnly,
  }) {
    final cellDateOnly = DateTime(date.year, date.month, date.day);
    final isFuture = cellDateOnly.isAfter(todayDateOnly);
    final isToday = cellDateOnly.isAtSameMomentAs(todayDateOnly);

    // Default color for empty
    Color circleColor = isCurrentMonth ? const Color(0xFF2C2C2E) : const Color(0xFF1E1E1E);
    Widget icon = const SizedBox.shrink();
    Color textColor = isCurrentMonth ? Colors.white : Colors.white38;
    
    if (isToday && log == null && isCurrentMonth) {
       textColor = const Color(0xFF39B581);
    }

    if (log != null) {
      if (log.moodScore == 5) {
        circleColor = const Color(0xFF39B581); // Teal/Green
        icon = const Icon(Icons.sentiment_very_satisfied, color: Colors.black, size: 28);
      } else if (log.moodScore == 4) {
        circleColor = const Color(0xFF8CC63F); // Lime Green
        icon = const Icon(Icons.sentiment_satisfied, color: Colors.black, size: 28);
      } else if (log.moodScore == 3) {
        circleColor = const Color(0xFF5BA4E5); // Blue
        icon = const Icon(Icons.sentiment_neutral, color: Colors.black, size: 28);
      } else if (log.moodScore == 2) {
        circleColor = const Color(0xFFF68C2C); // Orange
        icon = const Icon(Icons.sentiment_dissatisfied, color: Colors.black, size: 28);
      } else {
        circleColor = const Color(0xFFE84142); // Red
        icon = const Icon(Icons.sentiment_very_dissatisfied, color: Colors.black, size: 28);
      }
    } else if (!isFuture && isCurrentMonth) {
      // Past or present date without entry
      circleColor = const Color(0xFF2C2C2E); // lighter grey
      icon = const Icon(Icons.add, color: Colors.white54, size: 20);
    } else {
       // Future or not current month
       if(!isCurrentMonth) {
         circleColor = Colors.transparent; // Match the image where other months don't show circles, or very dim
       } else {
          circleColor = const Color(0xFF2C2C2E);
       }
    }

    return GestureDetector(
      onTap: () {
        if (!isCurrentMonth) return;
        
        if (isFuture) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Date is yet to come'),
              duration: Duration(seconds: 2),
            ),
          );
        } else if (log == null) {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (_) => MoodSelectionScreen(initialDate: date),
            ),
          );
        }
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: circleColor,
              shape: BoxShape.circle,
            ),
            child: Center(child: icon),
          ),
          const SizedBox(height: 6),
          Text(
            isCurrentMonth ? date.day.toString() : _getShortMonthOrDay(date),
            style: TextStyle(
              color: textColor,
              fontSize: 12,
              fontWeight: isToday ? FontWeight.bold : FontWeight.normal,
            ),
          ),
        ],
      ),
    );
  }

  String _getShortMonthOrDay(DateTime date) {
    if (date.day == 1) {
      return DateFormat('MMM').format(date);
    }
    return date.day.toString();
  }
}

class _WeekdayLabel extends StatelessWidget {
  final String label;

  const _WeekdayLabel(this.label);

  @override
  Widget build(BuildContext context) {
    return Text(
      label,
      style: const TextStyle(
        color: Colors.white54,
        fontSize: 12,
      ),
    );
  }
}
