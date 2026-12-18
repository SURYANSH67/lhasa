# Vastu Planner · pre-change audit

The website uses Next 14 App Router, React and TypeScript. No Vite application is present. /vastu-planner mounts VastuPlanner. /studio/vastu provides report review. Next handles vastu-reports, plan retrieval, review-session, detect-plan and interpret. The latter AI services use server-side configuration. OPENAI_API_KEY is present in the running service. Provider validity and billing were not tested. Keep interpretation opt-in. Frontend MySQL settings exist for lhasa_vastu_leads and lhasa_vastu_reports. Connectivity is unverified.

The browser accepts JPEG, PNG and PDF up to 10 MB. FloorPlanDetectionReview overlays ONNX Runtime Web and vectorize output. The bundled MIT FloorPlanNet model uses synthetic training data. No representative residential test set was found. On-device segmentation does not read dimensions or labels. Vastu2DPreview and Vastu3DPreview, VastuHouseDesigner and VastuInteriorDesigner use direction-based rooms, editable rectangles, SVG, React Three Fiber, Drei and GLB assets. The local draft is shared across drawings. Passing detections through this rectangle editor would lose polygons and allow structural edits.

FastAPI has health, private upload, preview, status, project GET and delete routes. Storage validates signatures and issues private tokens. RecognitionJobManager has no connected inference worker. MySQL or SQLite supports lhasa_fp_plans, jobs, recognition, revisions and 3d_projects. DATABASE_URL / MYSQL_URL is missing in the backend process, blocking uploads. Configure STORAGE_PATH outside public files, MODEL_PATH, MAX_UPLOAD_MB and CORS_ORIGINS. Keep STUDIO_API_KEY private. OpenCV, ONNX Runtime and PyMuPDF are installed. PaddleOCR and Paddle are absent. TypeScript and three backend tests passed before changes.

Sequence
1. Connect authenticated jobs and results to existing storage, add optional OCR, verify inference and upload errors.
2. Store recognition and verified polygon revisions separately. Use existing scene table for furnishings. No destructive migration needed.
3. Share geometry across locked SVG and Three.js views. Confirm scale before furnishing. Preserve the manual path.
4. Test saves, isolation, exports and performance with real drawings before VPS rollout. Confirm deployment target, database and backups first.
