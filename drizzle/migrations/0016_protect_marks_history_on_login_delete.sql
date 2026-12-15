DO $$ DECLARE v_def text; BEGIN
 SELECT pg_get_functiondef('public.admin_check_delete_account(uuid,uuid)'::regprocedure) INTO v_def;
 v_def := replace(v_def, ' RETURN v_row;', E' IF EXISTS (SELECT 1 FROM public.script_marks_history WHERE changed_by=_target_id) THEN RAISE EXCEPTION ''This login is linked to marks history. Deactivate it instead; history is protected.''; END IF;\n RETURN v_row;');
 EXECUTE v_def;
 SELECT pg_get_functiondef('public.guard_profile_delete()'::regprocedure) INTO v_def;
 v_def := replace(v_def, ' RETURN OLD;', E' IF EXISTS (SELECT 1 FROM public.script_marks_history WHERE changed_by=OLD.id) THEN RAISE EXCEPTION ''This login is linked to marks history. Deactivate it instead; history is protected.''; END IF;\n RETURN OLD;');
 EXECUTE v_def;
END $$;