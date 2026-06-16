import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

class NewImportantDayState {
  final String? category;
  final String? occasion; // This maps to title or customLabel
  final DateTime? date;
  final String? notes;
  final String? attachmentPath;

  NewImportantDayState({
    this.category,
    this.occasion,
    this.date,
    this.notes,
    this.attachmentPath,
  });

  NewImportantDayState copyWith({
    String? category,
    String? occasion,
    DateTime? date,
    String? notes,
    String? attachmentPath,
  }) {
    return NewImportantDayState(
      category: category ?? this.category,
      occasion: occasion ?? this.occasion,
      date: date ?? this.date,
      notes: notes ?? this.notes,
      attachmentPath: attachmentPath ?? this.attachmentPath,
    );
  }
}

class NewImportantDayNotifier extends StateNotifier<NewImportantDayState> {
  NewImportantDayNotifier() : super(NewImportantDayState());

  void setCategory(String category) {
    state = state.copyWith(category: category);
  }

  void setOccasion(String occasion) {
    state = state.copyWith(occasion: occasion);
  }

  void setDate(DateTime date) {
    state = state.copyWith(date: date);
  }

  void setNotes(String notes) {
    state = state.copyWith(notes: notes);
  }

  void setAttachmentPath(String path) {
    state = state.copyWith(attachmentPath: path);
  }

  void reset() {
    state = NewImportantDayState();
  }
}

final newImportantDayProvider =
    StateNotifierProvider<NewImportantDayNotifier, NewImportantDayState>((ref) {
      return NewImportantDayNotifier();
    });
