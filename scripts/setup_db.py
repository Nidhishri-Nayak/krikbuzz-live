"""
Run this once to set up the database outside Docker.
Usage: python scripts/setup_db.py
"""
import asyncio
import sys
sys.path.insert(0, "backend")

from app.core.database import Base, engine


async def setup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✓ Database tables created")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(setup())
