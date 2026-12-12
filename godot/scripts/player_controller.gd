extends CharacterBody3D
class_name CityTycoonPlayer

const CHARACTER_SCENE := "res://assets/kenney/packs/mini-characters/character-male-a.glb"

@export var walk_speed := 5.0
@export var sprint_speed := 8.0
@export var acceleration := 18.0
@export var mouse_sensitivity := 0.0025

var camera_pivot: Node3D
var camera: Camera3D
var yaw := 0.0
var pitch := -0.18
var character_visual: Node3D

func _ready() -> void:
	_build_character()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _build_character() -> void:
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.34
	capsule.height = 1.75
	var collider := CollisionShape3D.new()
	collider.shape = capsule
	collider.position.y = 0.88
	add_child(collider)

	var character_pack := load(CHARACTER_SCENE) as PackedScene
	if character_pack != null:
		character_visual = character_pack.instantiate() as Node3D
		character_visual.name = "KenneyPlayerCharacter"
		character_visual.position.y = 0.0
		character_visual.scale = Vector3.ONE
		add_child(character_visual)
	else:
		push_error("Player character model could not be loaded: " + CHARACTER_SCENE)
		var fallback := MeshInstance3D.new()
		var body_mesh := CapsuleMesh.new()
		body_mesh.radius = 0.34
		body_mesh.height = 1.72
		fallback.mesh = body_mesh
		fallback.position.y = 0.9
		var skin := StandardMaterial3D.new()
		skin.albedo_color = Color(0.08, 0.55, 0.52)
		fallback.material_override = skin
		add_child(fallback)

	camera_pivot = Node3D.new()
	camera_pivot.position.y = 1.55
	add_child(camera_pivot)
	camera = Camera3D.new()
	camera.position = Vector3(0.0, 1.2, 5.5)
	camera.current = true
	camera_pivot.add_child(camera)
	camera_pivot.rotation.x = pitch

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		yaw -= event.relative.x * mouse_sensitivity
		pitch = clampf(pitch - event.relative.y * mouse_sensitivity, -1.05, 0.55)
		camera_pivot.rotation.x = pitch
		rotation.y = yaw
	if event.is_action_pressed("ui_cancel"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _physics_process(delta: float) -> void:
	var input_vector := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var direction := (transform.basis * Vector3(input_vector.x, 0.0, input_vector.y)).normalized()
	var speed := sprint_speed if Input.is_action_pressed("sprint") else walk_speed
	if direction.length() > 0.05:
		velocity.x = move_toward(velocity.x, direction.x * speed, acceleration * delta)
		velocity.z = move_toward(velocity.z, direction.z * speed, acceleration * delta)
	else:
		velocity.x = move_toward(velocity.x, 0.0, acceleration * delta)
		velocity.z = move_toward(velocity.z, 0.0, acceleration * delta)
	if not is_on_floor():
		velocity.y -= 22.0 * delta
	else:
		velocity.y = -0.1
	move_and_slide()
