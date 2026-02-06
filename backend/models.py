"""SQLModel schemas for User and Todo"""

from typing import Optional, List
from sqlmodel import SQLModel, Field, Relationship, Column
from datetime import datetime
import uuid
from sqlalchemy import DateTime, func


class UserBase(SQLModel):
    email: str = Field(index=True, unique=True)
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), server_default=func.now())
    )


class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    updated_at: Optional[datetime] = Field(
        sa_column=Column(DateTime(timezone=True), onupdate=func.now())
    )

    # Relationship to todos
    todos: List["Todo"] = Relationship(back_populates="owner")


class TodoBase(SQLModel):
    title: str
    description: Optional[str] = None
    completed: bool = Field(default=False)
    created_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), server_default=func.now())
    )


class Todo(TodoBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    updated_at: Optional[datetime] = Field(
        sa_column=Column(DateTime(timezone=True), onupdate=func.now())
    )

    # Foreign key to user
    user_id: uuid.UUID = Field(foreign_key="user.id")

    # Relationship back to user
    owner: Optional[User] = Relationship(back_populates="todos")


class TodoCreate(TodoBase):
    pass


class TodoUpdate(SQLModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None


class TodoResponse(TodoBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: Optional[datetime]
    user_id: uuid.UUID
