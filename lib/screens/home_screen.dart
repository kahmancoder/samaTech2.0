
import 'package:flutter/material.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 200.0,
            floating: false,
            pinned: true,
            backgroundColor: const Color(0xFF050505),
            flexibleSpace: FlexibleSpaceBar(
              title: const Text('SamaTechnicien', style: TextStyle(fontWeight: FontWeight.bold)),
              background: Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [Color(0xFF1E3A8A), Color(0xFF050505)],
                  ),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(24.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    "L'artisanat réinventé.",
                    style: TextStyle(fontSize: 40, fontWeight: FontWeight.bold, height: 1.1),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    "Connectez-vous aux meilleurs experts certifiés du Sénégal.",
                    style: TextStyle(color: Colors.white.withOpacity(0.6), fontSize: 16),
                  ),
                  const SizedBox(height: 40),
                  _buildCategoryGrid(),
                  const SizedBox(height: 40),
                  _buildPromotionCard(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCategoryGrid() {
    final categories = [
      {'name': 'Électricité', 'icon': Icons.electrical_services, 'color': Colors.amber},
      {'name': 'Plomberie', 'icon': Icons.plumbing, 'color': Colors.blue},
      {'name': 'Maçonnerie', 'icon': Icons.house, 'color': Colors.orange},
      {'name': 'Peinture', 'icon': Icons.format_paint, 'color': Colors.pink},
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 1.2,
      ),
      itemCount: categories.length,
      itemBuilder: (context, index) {
        final cat = categories[index];
        return Container(
          decoration: BoxDecoration(
            color: Colors.white.withOpacity(0.05),
            borderRadius: BorderRadius.circular(32),
            border: Border.all(color: Colors.white.withOpacity(0.08)),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(cat['icon'] as IconData, color: cat['color'] as Color, size: 32),
              const SizedBox(height: 12),
              Text(cat['name'] as String, style: const TextStyle(fontWeight: FontWeight.bold)),
            ],
          ),
        );
      },
    );
  }

  Widget _buildPromotionCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(32),
      decoration: BoxDecoration(
        color: const Color(0xFF2563EB),
        borderRadius: BorderRadius.circular(40),
        boxShadow: [
          BoxShadow(color: const Color(0xFF2563EB).withOpacity(0.3), blurRadius: 20, offset: const Offset(0, 10)),
        ],
      ),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text("Besoin d'urgence ?", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 24)),
          SizedBox(height: 8),
          Text("Nos électriciens à Dakar interviennent en moins de 45 minutes.", style: TextStyle(color: Colors.white70)),
        ],
      ),
    );
  }
}
