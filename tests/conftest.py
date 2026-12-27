"""
Pytest configuration and shared fixtures.
Uses an in-memory SQLite database for speed.
"""
import asyncio
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Use SQLite for tests (no Postgres needed)
TEST_DATABASE_URL = "sqlite+aiosqlite:///./test_krikbuzz.db"


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    from app.core.database import Base
    engine = create_async_engine(TEST_DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture(scope="function")
async def db_session(test_engine):
    session_factory = async_sessionmaker(test_engine, expire_on_commit=False)
    async with session_factory() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture(scope="session")
async def app_client(test_engine):
    """HTTP test client with DB overridden to test SQLite."""
    from app.core.database import get_db
    from app.main import app

    session_factory = async_sessionmaker(test_engine, expire_on_commit=False)

    async def override_get_db():
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db

    # Disable simulator on test startup
    import app.main as main_module
    original_startup = main_module.startup

    async def test_startup():
        from app.core.database import Base
        async with test_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        await main_module._ensure_admin()

    app.router.on_startup.clear()
    app.router.on_startup.append(test_startup)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client

    app.dependency_overrides.clear()
