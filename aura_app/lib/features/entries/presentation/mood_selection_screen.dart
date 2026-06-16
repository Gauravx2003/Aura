import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'activity_details_screen.dart';

class MoodSelectionScreen extends StatefulWidget {
  final DateTime initialDate;

  const MoodSelectionScreen({super.key, required this.initialDate});

  @override
  State<MoodSelectionScreen> createState() => _MoodSelectionScreenState();
}

class _MoodSelectionScreenState extends State<MoodSelectionScreen> {
  late DateTime _selectedDate;
  late TimeOfDay _selectedTime;

  @override
  void initState() {
    super.initState();
    _selectedDate = widget.initialDate;
    _selectedTime = TimeOfDay.now();
  }

  void _selectMood(int moodScore) {
    // Navigate to next screen
    final logDateTime = DateTime(
      _selectedDate.year,
      _selectedDate.month,
      _selectedDate.day,
      _selectedTime.hour,
      _selectedTime.minute,
    );
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => ActivityDetailsScreen(
          logDate: logDateTime,
          moodScore: moodScore,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.close, color: Colors.white54),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const SizedBox(height: 40),
              const Text(
                'How are you?',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 32,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 32),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  GestureDetector(
                    onTap: () async {
                      final date = await showDatePicker(
                        context: context,
                        initialDate: _selectedDate,
                        firstDate: DateTime(2000),
                        lastDate: DateTime.now(),
                      );
                      if (date != null) {
                        setState(() => _selectedDate = date);
                      }
                    },
                    child: Row(
                      children: [
                        const Icon(Icons.calendar_today, color: Color(0xFF39B581), size: 18),
                        const SizedBox(width: 8),
                        Text(
                          _selectedDate.difference(DateTime.now()).inDays == 0
                              ? 'Today, ${DateFormat('d MMMM').format(_selectedDate)}'
                              : DateFormat('d MMMM yyyy').format(_selectedDate),
                          style: const TextStyle(color: Color(0xFF39B581), fontSize: 16),
                        ),
                        const Icon(Icons.arrow_drop_down, color: Color(0xFF39B581)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 24),
                  GestureDetector(
                    onTap: () async {
                      final time = await showTimePicker(
                        context: context,
                        initialTime: _selectedTime,
                      );
                      if (time != null) {
                        setState(() => _selectedTime = time);
                      }
                    },
                    child: Row(
                      children: [
                        const Icon(Icons.access_time, color: Color(0xFF39B581), size: 18),
                        const SizedBox(width: 8),
                        Text(
                          _selectedTime.format(context),
                          style: const TextStyle(color: Color(0xFF39B581), fontSize: 16),
                        ),
                        const Icon(Icons.arrow_drop_down, color: Color(0xFF39B581)),
                      ],
                    ),
                  ),
                ],
              ),
              const Spacer(),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _buildMoodIcon(5, 'rad', const Color(0xFF39B581), Icons.sentiment_very_satisfied), // Teal/Green
                  _buildMoodIcon(4, 'good', const Color(0xFF8CC63F), Icons.sentiment_satisfied),      // Lime Green
                  _buildMoodIcon(3, 'meh', const Color(0xFF5BA4E5), Icons.sentiment_neutral),         // Blue
                  _buildMoodIcon(2, 'bad', const Color(0xFFF68C2C), Icons.sentiment_dissatisfied),    // Orange
                  _buildMoodIcon(1, 'awful', const Color(0xFFE84142), Icons.sentiment_very_dissatisfied), // Red
                ],
              ),
              const Spacer(flex: 2),
              Align(
                alignment: Alignment.bottomRight,
                child: TextButton.icon(
                  onPressed: () {
                    // Navigate to Edit Moods (Stub)
                  },
                  icon: Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: const Color(0xFF39B581)),
                    ),
                    child: const Icon(Icons.edit, color: Color(0xFF39B581), size: 16),
                  ),
                  label: const Text('Edit Moods', style: TextStyle(color: Color(0xFF39B581))),
                ),
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMoodIcon(int score, String label, Color color, IconData icon) {
    return GestureDetector(
      onTap: () => _selectMood(score),
      child: Column(
        children: [
          Container(
            width: 60,
            height: 60,
            decoration: BoxDecoration(
              color: color,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: Colors.black, size: 40),
          ),
          const SizedBox(height: 8),
          Text(
            label,
            style: TextStyle(color: color, fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }
}
