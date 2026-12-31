"""Strict Pydantic v2 request and response schemas."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator


class PredictionRequest(BaseModel):
    dataset_scope: Literal["core", "v4"] = "core"
    model_name: Literal["best", "linear_regression", "decision_tree", "random_forest", "gradient_boosting"] = "best"
    brand: str = Field(..., min_length=1, max_length=60)
    model: str = Field(..., min_length=1, max_length=80)
    year: int = Field(..., ge=1995, le=2026)
    km_driven: int = Field(..., ge=100, le=900000)
    fuel_type: str = Field(..., min_length=2, max_length=30)
    transmission_type: str = Field(..., min_length=2, max_length=30)
    seller_type: str = Field(default="Individual", min_length=2, max_length=40)
    mileage: Optional[float] = Field(default=None, ge=4.0, le=45.0)
    engine: Optional[float] = Field(default=None, ge=600.0, le=7000.0)
    max_power: Optional[float] = Field(default=None, ge=25.0, le=1000.0)
    seats: int = Field(default=5, ge=2, le=10)
    # Optional v4-specific fields (honestly separated from core dataset)
    owner: Optional[str] = Field(default="First Owner", max_length=40)
    location: Optional[str] = Field(default="Mumbai", max_length=60)
    drivetrain: Optional[str] = Field(default="FWD", max_length=20)
    torque_nm: Optional[float] = Field(default=None, ge=30.0, le=1200.0)
    fuel_tank_capacity: Optional[float] = Field(default=None, ge=15.0, le=120.0)
    save_to_history: bool = True

    @field_validator("brand", "model", "fuel_type", "transmission_type", "seller_type")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = " ".join(v.strip().split())
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class SaveVehicleRequest(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120, pattern=r"^[a-z0-9-]+$")
    notes: str = Field(default="", max_length=400)


class CompareRequest(BaseModel):
    slugs: list[str] = Field(..., min_length=2, max_length=3)


class FeedbackRequest(BaseModel):
    prediction_id: Optional[int] = Field(default=None, ge=1)
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(default="", max_length=600)
