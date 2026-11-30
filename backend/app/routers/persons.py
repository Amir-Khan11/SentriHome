import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.person import Person
from app.models.face_sample import FaceSample
from app.schemas.person import PersonCreate, PersonUpdate, PersonOut
from app.core.auth import get_current_admin
from app.ml.face_engine import face_engine
from app.utils.file_storage import base64_to_cv2, save_face_sample_image, delete_person_files

router = APIRouter(prefix="/api/persons", tags=["persons"])

@router.get("", response_model=List[PersonOut])
def list_persons(
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    persons = db.query(Person).order_by(Person.name.asc()).all()
    results = []
    for p in persons:
        sample_count = len(p.samples)
        thumb = p.samples[0].image_path if sample_count > 0 else None
        results.append(PersonOut(
            id=p.id,
            name=p.name,
            role_notes=p.role_notes,
            is_authorized=p.is_authorized,
            consent_given=p.consent_given,
            created_at=p.created_at,
            updated_at=p.updated_at,
            samples_count=sample_count,
            thumbnail_path=thumb
        ))
    return results

@router.post("", response_model=PersonOut, status_code=status.HTTP_201_CREATED)
def register_person(
    data: PersonCreate,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    # Mandatory consent check
    if not data.consent_given:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Biometric enrollment requires explicit user consent."
        )

    if not data.images_base64:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one face sample image is required for enrollment."
        )

    # Create Person in DB
    new_person = Person(
        name=data.name.strip(),
        role_notes=data.role_notes.strip() if data.role_notes else "Resident",
        is_authorized=data.is_authorized,
        consent_given=True
    )
    db.add(new_person)
    db.commit()
    db.refresh(new_person)

    valid_samples = 0
    thumbnail_path = None

    for idx, b64_img in enumerate(data.images_base64):
        cv_img = base64_to_cv2(b64_img)
        if cv_img is None:
            continue

        # Detect face and extract embedding
        detections = face_engine.detect_faces(cv_img, score_threshold=0.50)
        if not detections:
            # If no face detected via YuNet, skip sample or allow synthetic if in test mode
            continue

        best_det = max(detections, key=lambda d: d["confidence"])
        embedding = face_engine.extract_embedding(cv_img, best_det["raw_face"])
        if embedding is None:
            continue

        # Save sample image to disk
        img_rel_path = save_face_sample_image(new_person.id, idx + 1, cv_img)
        if not thumbnail_path:
            thumbnail_path = img_rel_path

        # Save FaceSample record
        sample_record = FaceSample(
            person_id=new_person.id,
            image_path=img_rel_path,
            embedding_json=json.dumps(embedding.tolist()),
            quality_score=best_det["confidence"]
        )
        db.add(sample_record)
        valid_samples += 1

    if valid_samples == 0:
        # If no valid faces were detectable in any of the provided samples, rollback
        db.delete(new_person)
        db.commit()
        delete_person_files(new_person.id)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No clear face could be detected in the provided samples. Please ensure good lighting and face camera directly."
        )

    db.commit()
    db.refresh(new_person)

    return PersonOut(
        id=new_person.id,
        name=new_person.name,
        role_notes=new_person.role_notes,
        is_authorized=new_person.is_authorized,
        consent_given=new_person.consent_given,
        created_at=new_person.created_at,
        updated_at=new_person.updated_at,
        samples_count=valid_samples,
        thumbnail_path=thumbnail_path
    )

@router.get("/{person_id}", response_model=PersonOut)
def get_person(
    person_id: int,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    p = db.query(Person).filter(Person.id == person_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Person not found")
    
    thumb = p.samples[0].image_path if p.samples else None
    return PersonOut(
        id=p.id,
        name=p.name,
        role_notes=p.role_notes,
        is_authorized=p.is_authorized,
        consent_given=p.consent_given,
        created_at=p.created_at,
        updated_at=p.updated_at,
        samples_count=len(p.samples),
        thumbnail_path=thumb
    )

@router.put("/{person_id}", response_model=PersonOut)
def update_person(
    person_id: int,
    data: PersonUpdate,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    p = db.query(Person).filter(Person.id == person_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Person not found")

    if data.name is not None:
        p.name = data.name.strip()
    if data.role_notes is not None:
        p.role_notes = data.role_notes.strip()
    if data.is_authorized is not None:
        p.is_authorized = data.is_authorized

    db.commit()
    db.refresh(p)

    thumb = p.samples[0].image_path if p.samples else None
    return PersonOut(
        id=p.id,
        name=p.name,
        role_notes=p.role_notes,
        is_authorized=p.is_authorized,
        consent_given=p.consent_given,
        created_at=p.created_at,
        updated_at=p.updated_at,
        samples_count=len(p.samples),
        thumbnail_path=thumb
    )

@router.patch("/{person_id}/toggle-access", response_model=PersonOut)
def toggle_person_access(
    person_id: int,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    p = db.query(Person).filter(Person.id == person_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Person not found")

    p.is_authorized = not p.is_authorized
    db.commit()
    db.refresh(p)

    thumb = p.samples[0].image_path if p.samples else None
    return PersonOut(
        id=p.id,
        name=p.name,
        role_notes=p.role_notes,
        is_authorized=p.is_authorized,
        consent_given=p.consent_given,
        created_at=p.created_at,
        updated_at=p.updated_at,
        samples_count=len(p.samples),
        thumbnail_path=thumb
    )

@router.delete("/{person_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_person(
    person_id: int,
    db: Session = Depends(get_db),
    admin = Depends(get_current_admin)
):
    p = db.query(Person).filter(Person.id == person_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Person not found")

    # Secure deletion: delete associated physical images from disk
    delete_person_files(person_id)

    # Delete person from DB (cascades and deletes FaceSample embeddings)
    db.delete(p)
    db.commit()
    return None
