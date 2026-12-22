
from backend import helpers


def test_plant_progress_for_two_completed_tasks_out_of_five():
    progress, growth_stage = helpers.calculate_plant_progress(2, 5)

    assert progress == 0.4
    assert growth_stage == 2


def test_plant_progress_for_no_completed_tasks():
    progress, growth_stage = helpers.calculate_plant_progress(0, 5)

    assert progress == 0.0
    assert growth_stage == 0


def test_plant_progress_for_all_completed_tasks():
    progress, growth_stage = helpers.calculate_plant_progress(5, 5)

    assert progress == 1.0
    assert growth_stage == 4


def test_plant_progress_for_zero_total_tasks():
    progress, growth_stage = helpers.calculate_plant_progress(0, 0)

    assert progress == 0.0
    assert growth_stage == 0


def test_plant_progress_is_capped_at_one():
    progress, growth_stage = helpers.calculate_plant_progress(6, 5)

    assert progress == 1.0
    assert growth_stage == 4
