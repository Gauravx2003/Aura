import 'package:flutter/material.dart';

class CustomBottomNavBar extends StatelessWidget {
  final int selectedIndex;
  final Function(int) onItemTapped;
  final VoidCallback onAddTapped;

  const CustomBottomNavBar({
    super.key,
    required this.selectedIndex,
    required this.onItemTapped,
    required this.onAddTapped,
  });

  @override
  Widget build(BuildContext context) {
    const Color activeColor = Colors.black;
    const Color inactiveColor = Colors.black54;
    const Color barColor = Color(0xFF39B581); // The teal/green color from image

    return Container(
      color: Colors.transparent,
      height: 95, // Account for the FAB sticking out
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.bottomCenter,
        children: [
          // Background of Bottom Nav
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: Container(
              height: 70,
              decoration: const BoxDecoration(color: barColor),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _buildNavItem(
                    Icons.list_alt,
                    'Entries',
                    0,
                    activeColor,
                    inactiveColor,
                  ),
                  _buildNavItem(
                    Icons.bar_chart,
                    'Stats',
                    1,
                    activeColor,
                    inactiveColor,
                  ),
                  const SizedBox(width: 60), // Space for floating button
                  _buildNavItem(
                    Icons.calendar_today,
                    'Calendar',
                    2,
                    activeColor,
                    inactiveColor,
                  ),
                  _buildNavItem(
                    Icons.more_horiz,
                    'More',
                    3,
                    activeColor,
                    inactiveColor,
                  ),
                ],
              ),
            ),
          ),

          // Floating Center Button
          Positioned(
            top: 0,
            child: GestureDetector(
              onTap: onAddTapped,
              child: Container(
                width: 65,
                height: 65,
                decoration: BoxDecoration(
                  color: barColor,
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.black, width: 3),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.2),
                      blurRadius: 8,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: const Icon(Icons.add, size: 36, color: Colors.black),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNavItem(
    IconData icon,
    String label,
    int index,
    Color activeColor,
    Color inactiveColor,
  ) {
    final isSelected = selectedIndex == index;
    final color = isSelected ? activeColor : inactiveColor;

    return InkWell(
      onTap: () => onItemTapped(index),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: color, size: 26),
          const SizedBox(height: 4),
          Text(
            label,
            style: TextStyle(
              color: color,
              fontSize: 12,
              fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
            ),
          ),
        ],
      ),
    );
  }
}
