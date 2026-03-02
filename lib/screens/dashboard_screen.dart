
import 'package:flutter/material.dart';
import 'package:google_generative_ai/google_generative_ai.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final _aiController = TextEditingController();
  String _aiResponse = "";
  bool _isAiLoading = false;

  Future<void> _askAi() async {
    if (_aiController.text.isEmpty) return;
    setState(() {
      _isAiLoading = true;
      _aiResponse = "";
    });

    try {
      // Note: In a real app, secure your API Key in environment variables
      const apiKey = String.fromEnvironment('API_KEY'); 
      final model = GenerativeModel(model: 'gemini-1.5-flash', apiKey: apiKey);
      
      final prompt = "Tu es l'assistant de SamaTechnicien au Sénégal. Aide l'utilisateur : ${_aiController.text}";
      final content = [Content.text(prompt)];
      final response = await model.generateContent(content);
      
      setState(() {
        _aiResponse = response.text ?? "Désolé, je ne peux pas répondre pour le moment.";
      });
    } catch (e) {
      setState(() {
        _aiResponse = "Erreur technique de l'assistant IA.";
      });
    } finally {
      setState(() => _isAiLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon Dashboard', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildAiSection(),
            const SizedBox(height: 40),
            const Text("Dernières Interventions", style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            _buildInterventionList(),
          ],
        ),
      ),
    );
  }

  Widget _buildAiSection() {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: const Color(0xFF111111),
        borderRadius: BorderRadius.circular(32),
        border: Border.all(color: const Color(0xFF2563EB).withOpacity(0.3)),
      ),
      child: Column(
        children: [
          const Row(
            children: [
              Icon(Icons.psychology, color: Color(0xFF2563EB)),
              SizedBox(width: 12),
              Text("Assistant Core IA", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            ],
          ),
          const SizedBox(height: 20),
          TextField(
            controller: _aiController,
            maxLines: 3,
            decoration: InputDecoration(
              hintText: "Décrivez votre panne...",
              filled: true,
              fillColor: Colors.black.withOpacity(0.3),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
            ),
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _isAiLoading ? null : _askAi,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2563EB),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              child: _isAiLoading 
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : const Text("Lancer le diagnostic"),
            ),
          ),
          if (_aiResponse.isNotEmpty) ...[
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.blue.withOpacity(0.05), borderRadius: BorderRadius.circular(16)),
              child: Text(_aiResponse, style: const TextStyle(height: 1.5, color: Colors.white70)),
            ),
          ]
        ],
      ),
    );
  }

  Widget _buildInterventionList() {
    return ListView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: 3,
      itemBuilder: (context, index) {
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          color: const Color(0xFF111111),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
          child: ListTile(
            contentPadding: const EdgeInsets.all(16),
            leading: CircleAvatar(backgroundColor: Colors.blue.withOpacity(0.1), child: const Icon(Icons.flash_on, color: Colors.blue)),
            title: const Text("Réparation Tableau Électrique", style: TextStyle(fontWeight: FontWeight.bold)),
            subtitle: const Text("Dakar Plateau • 12 Oct 2026"),
            trailing: const Text("15.000 F", style: TextStyle(fontWeight: FontWeight.bold, color: Colors.blue)),
          ),
        );
      },
    );
  }
}
