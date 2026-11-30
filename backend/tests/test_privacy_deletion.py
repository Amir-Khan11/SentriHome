import json
from pathlib import Path
from app.models.person import Person
from app.models.face_sample import FaceSample
from app.config import FACES_DIR

def test_delete_person_removes_embeddings_and_photos(client, db, admin_token_headers):
    # 1. Create a person with samples and dummy photo files
    person = Person(
        name="Privacy Test Subject",
        role_notes="Guest",
        is_authorized=True,
        consent_given=True
    )
    db.add(person)
    db.commit()
    db.refresh(person)

    # Create dummy photo on disk
    FACES_DIR.mkdir(parents=True, exist_ok=True)
    dummy_photo = FACES_DIR / f"person_{person.id}_sample_1_12345.jpg"
    dummy_photo.write_text("fake image content")
    assert dummy_photo.exists()

    sample = FaceSample(
        person_id=person.id,
        image_path=f"/media/faces/{dummy_photo.name}",
        embedding_json=json.dumps([0.1] * 128),
        quality_score=0.95
    )
    db.add(sample)
    db.commit()

    # 2. Delete person via API
    res_del = client.delete(f"/api/persons/{person.id}", headers=admin_token_headers)
    assert res_del.status_code == 204

    # 3. Verify Person record is deleted from DB
    deleted_p = db.query(Person).filter(Person.id == person.id).first()
    assert deleted_p is None

    # 4. Verify FaceSample records are cascaded & deleted from DB
    samples = db.query(FaceSample).filter(FaceSample.person_id == person.id).all()
    assert len(samples) == 0

    # 5. Verify physical photo files are permanently erased from disk
    assert not dummy_photo.exists()
