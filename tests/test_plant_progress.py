from backend import helpers


def test_plant_progress_for_two_completed_tasks_out_of_five():
    progress, growth_stage = helpers.calculate_plant_progress(2, 5)

    assert progress == 0.4
    assert growth_stage == 2
