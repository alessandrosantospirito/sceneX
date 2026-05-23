Today we are introducing **sceneX 5.5**, our most capable scene graph model family yet. It improves structured visual reasoning across dense object layouts, long relation traces, and deployment settings where the model has to move from raw detections to an inspectable graph without losing the small details that usually make a scene interesting.

sceneX 5.5 is released in three variants. **sceneX-5.5 schnell** is built for real-time previews and edge deployments. **sceneX-5.5 klar** is optimized for review workflows where explanations and evidence traces matter. **sceneX-5.5 fundiert** is the strongest model in the family, intended for high-accuracy offline evaluation and report generation.

{{figure:latency-frontier}}

## Three models, one graph interface

schnell, klar, and fundiert share the same relation vocabulary and output schema, but use different inference paths. schnell prunes candidate pairs early and keeps latency low. klar keeps additional evidence around each relation so reviewers can inspect alternatives. fundiert runs the full refinement stack and prioritizes the best final graph.

This lets teams use the same interface across the deployment ladder. A live system can call schnell first, ask klar for a readable explanation when a relation is uncertain, and run fundiert for reports that need the strongest available result. Same graph format, different amounts of patience.

{{figure:visual-reasoning-index}}

## Stronger visual reasoning

sceneX-5.5 fundiert sets a new high-water mark for our release suite. The largest gains come from crowded images where relation prediction requires keeping many object pairs active at once: a cup can be on a table, beside a notebook, and partially occluded by a hand, all without the model deciding that the table has become the protagonist.

The model is trained to preserve graph consistency over longer prediction traces. This improves relation recall on small objects and reduces contradictions between neighboring triplets. It is especially helpful in scenes where object boxes are correct but relation evidence is ambiguous, which is where older models often became confidently vague.

{{figure:evaluation-suite}}

## Reliability and transparency

Scene graph models are useful because they expose structure. sceneX 5.5 leans into that: subject and object boxes, relation alternatives, and confidence movement are all available to the review layer. The goal is not to make the model sound certain. The goal is to make it easier to inspect when it is right, and easier to correct when it is not.

klar is the default choice for this kind of review. It is not the fastest variant and not the highest-scoring variant, but it gives people the clearest path from image evidence to relation output. In practice, that makes it a good middle ground for annotation teams, teaching tools, and internal model debugging.

## Availability

sceneX-5.5 schnell is available for live preview pipelines, sceneX-5.5 klar is available for review and educational workflows, and sceneX-5.5 fundiert is available for offline benchmark and report generation. All three variants are compatible with the existing leaderboard, training-metric, and evaluation-image views.

## References

- Scene Graph Generations Team. *sceneX 5.5 System Card: Visual Relation Reasoning at Deployment Scale*. Fictional release note, 2027.
- Orchard Evaluation Group. *The Scene Graph Reasoning Index: A Multi-Dataset External Evaluation for Structured Vision Models*. Fictional benchmark report, 2027.
- Tan, R.; Silva, I.; Nguyen, P. *Readable Relation Evidence for Human Review of Scene Graph Predictions*. Fictional workshop paper, 2027.
- Edge Graph Working Group. *Latency-Capability Frontiers for Static Scene Understanding Systems*. Fictional deployment memo, 2027.
